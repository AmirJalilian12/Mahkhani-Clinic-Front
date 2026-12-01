export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const errors = {
  403: "حساب شما اجازهٔ این عملیات را ندارد.",
  429: "تعداد درخواست‌ها زیاد است. کمی صبر کنید و دوباره تلاش کنید.",
  502: "ارتباط با بک‌اند برقرار نیست. از اجرا بودن API و درست بودن API_URL مطمئن شوید.",
};

export function createApi({ session, preview, fetchImpl = globalThis.fetch }) {
  async function request(path, { method = "GET", body, auth = false, signal } = {}) {
    signal?.throwIfAborted();
    if (preview) {
      if (method !== "GET") throw new Error("در پیش‌نمایش هیچ اطلاعاتی ثبت نمی‌شود.");
      return preview(path);
    }
    const endpoint = new URL(`/api/${path}`, "https://clinic.local");
    if (endpoint.origin !== "https://clinic.local" || !endpoint.pathname.startsWith("/api/") || endpoint.hash)
      throw new Error("مسیر API معتبر نیست.");
    const login = endpoint.pathname === "/api/auth/login";
    const access = auth ? session.getAccess() : null;
    if (auth && !access) throw new ApiError("برای دیدن این بخش ابتدا وارد شوید.", 401);
    const requestSignal = access
      ? (signal ? AbortSignal.any([signal, access.controller.signal]) : access.controller.signal)
      : signal;
    const headers = { Accept: "application/json" };
    if (access) headers.Authorization = `Bearer ${access.token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";

    let res;
    try {
      res = await fetchImpl(endpoint.pathname + endpoint.search, {
        method, headers, signal: requestSignal,
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store", redirect: "error", credentials: "omit",
      });
    } catch (error) {
      if (requestSignal?.aborted || error.name === "AbortError") throw error;
      throw new Error("ارتباط با API برقرار نشد. از اجرا بودن بک‌اند مطمئن شوید.");
    }
    requestSignal?.throwIfAborted();
    if (res.status === 401) {
      if (access) session.end("rejected", access);
      throw new ApiError(login
        ? "شماره موبایل یا رمز عبور درست نیست، یا حساب موقتاً قفل شده است."
        : "نشست معتبر نیست. دوباره وارد شوید.", 401);
    }
    if (res.status === 404) throw new ApiError(login
      ? "ورود با موبایل در بک‌اند فعال نیست."
      : "مورد درخواستی پیدا نشد.", 404);
    if (errors[res.status]) throw new ApiError(errors[res.status], res.status);
    if (res.status >= 500)
      throw new ApiError("سرور نتوانست درخواست را انجام دهد. اتصال دیتابیس و تنظیمات سرور را بررسی کنید.", res.status);
    if (!res.ok) {
      if (login && res.status === 400)
        throw new ApiError("شمارهٔ موبایل و رمز عبور را بررسی کنید.", 400);
      const data = await res.json().catch(() => null);
      requestSignal?.throwIfAborted();
      const fields = Object.values(data?.errors || {}).flat().filter((x) => typeof x === "string");
      const detail = [data?.detail, data?.message].find((x) => typeof x === "string");
      throw new ApiError(fields.join(" • ") || detail || `درخواست انجام نشد (HTTP ${res.status}).`, res.status);
    }
    if (res.status === 204) return;
    const data = await res.json().catch(() => {
      requestSignal?.throwIfAborted();
      throw new Error(login ? "پاسخ ورود معتبر نیست." : "پاسخ API معتبر نیست.");
    });
    requestSignal?.throwIfAborted();
    return data;
  }

  async function signIn(mobile, password, signal) {
    const payload = await request("auth/login", {
      method: "POST", body: { mobile: mobile.trim(), password }, signal,
    });
    signal?.throwIfAborted();
    session.start(payload);
  }

  return { request, signIn };
}
