import { demo, getToken } from "./session.mjs";
import { samples } from "./samples.mjs";
export async function api(
  path,
  { method = "GET", body, auth = false, signal } = {},
) {
  const token = getToken();
  if (demo) {
    if (method !== "GET")
      throw new Error("در پیش‌نمایش هیچ اطلاعاتی ثبت نمی‌شود.");
    return samples(path);
  }
  if (auth && !token) throw new Error("برای دیدن این بخش ابتدا وارد شوید.");
  const headers = { Accept: "application/json" };
  if (auth) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch("/api/" + path, {
      method,
      body: body ? JSON.stringify(body) : undefined,
      headers,
      signal,
      cache: "no-store",
      redirect: "error",
      credentials: "omit",
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new Error(
      "ارتباط با API برقرار نشد. از اجرا بودن بک‌اند مطمئن شوید.",
    );
  }
  if (res.status === 401)
    throw new Error(
      path === "auth/login"
        ? "شماره موبایل یا رمز عبور درست نیست، یا حساب موقتاً قفل شده است."
        : "نشست معتبر نیست. خروج را بزنید و دوباره وارد شوید.",
    );
  if (res.status === 429)
    throw new Error(
      "تعداد درخواست‌ها زیاد است. کمی صبر کنید و دوباره تلاش کنید.",
    );
  if (res.status === 403)
    throw new Error("حساب شما اجازهٔ این عملیات را ندارد.");
  if (res.status === 404)
    throw new Error(
      path === "auth/login"
        ? "ورود با موبایل در بک‌اند فعال نیست."
        : "مورد درخواستی پیدا نشد.",
    );
  if (res.status === 502)
    throw new Error(
      "ارتباط با بک‌اند برقرار نیست. از اجرا بودن API و درست بودن API_URL مطمئن شوید.",
    );
  if (res.status >= 500)
    throw new Error(
      "سرور نتوانست درخواست را انجام دهد. اتصال دیتابیس و تنظیمات سرور را بررسی کنید.",
    );
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const errors = Object.values(data?.errors || {})
      .flat()
      .filter((x) => typeof x === "string");
    throw new Error(
      errors.join(" • ") ||
        data?.detail ||
        data?.message ||
        `درخواست انجام نشد (HTTP ${res.status}).`,
    );
  }
  return res.status === 204 ? undefined : res.json();
}
