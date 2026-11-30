import { api } from "../core/api.mjs";
import { demo, getToken, routeSignal, setToken } from "../core/session.mjs";
import { el, btn, page } from "./ui.mjs";
import { icon } from "./icons.mjs";

function field(form, caption, type, autocomplete, maxLength) {
  const label = el("label");
  const input = el("input");
  input.type = type;
  input.autocomplete = autocomplete;
  input.maxLength = maxLength;
  input.dir = "ltr";
  input.required = true;
  const group = el("div", null, "auth-field");
  input.id = `login-${autocomplete}`;
  label.htmlFor = input.id;
  label.append(el("span", caption));
  group.append(label, input);
  form.append(group);
  return input;
}

function loginPanel(parent, refresh, title) {
  if (demo) return;
  if (getToken()) {
    const box = el("section", null, "session-bar");
    const status = el("span", "وارد شده‌اید.");
    status.prepend(icon("lock"));
    const logout = btn("خروج", () => {
      setToken("");
      refresh();
    });
    logout.prepend(icon("logout"));
    box.append(status, logout);
    parent.append(box);
  } else {
    const box = el("section", null, "auth-shell");
    const aside = el("div", null, "auth-aside");
    const art = el("img");
    art.src = "assets/continuum.svg";
    art.alt = "";
    const badge = el("span", "آموزش و مراقبت بیمار", "eyebrow");
    badge.prepend(icon("pulse"));
    aside.append(badge, el("p", "دکتر حدیث ماه‌خانی"), art);
    const card = el("div", null, "auth-card");
    const mark = el("span", null, "tile-icon");
    mark.append(icon("lock"));
    const heading = el("h1", title);
    heading.tabIndex = -1;
    const form = el("form");
    const mobile = field(form, "شماره موبایل", "tel", "username", 32);
    const password = field(
      form,
      "رمز عبور",
      "password",
      "current-password",
      128,
    );
    mobile.inputMode = "tel";
    mobile.placeholder = "09xxxxxxxxx";
    const toggle = btn("نمایش", () => {
      const show = password.type === "password";
      password.type = show ? "text" : "password";
      toggle.lastChild.textContent = show ? "پنهان‌کردن" : "نمایش";
      toggle.setAttribute("aria-pressed", String(show));
    });
    toggle.classList.add("password-toggle");
    toggle.setAttribute("aria-label", "نمایش رمز ورود");
    toggle.setAttribute("aria-pressed", "false");
    toggle.prepend(icon("eye"));
    const passwordRow = el("div", null, "password-row");
    password.after(passwordRow);
    passwordRow.append(password, toggle);
    const submit = el("button", "ورود", "btn primary");
    submit.append(icon("arrow"));
    const status = el("p", "", "notice");
    status.setAttribute("role", "status");
    form.append(submit, status);
    form.onsubmit = async (event) => {
      event.preventDefault();
      const signal = routeSignal();
      submit.disabled = true;
      status.className = "notice loading";
      status.textContent = "در حال ورود…";
      const body = { mobile: mobile.value.trim(), password: password.value };
      password.value = "";
      try {
        const result = await api("auth/login", {
          method: "POST",
          body,
          signal,
        });
        if (signal.aborted) return;
        if (
          result?.tokenType !== "Bearer" ||
          typeof result.accessToken !== "string" ||
          !result.accessToken ||
          !Number.isInteger(result.expiresIn) ||
          result.expiresIn < 1 ||
          result.expiresIn > 900
        ) {
          throw new Error("پاسخ ورود معتبر نیست.");
        }
        setToken(result.accessToken, result.expiresIn);
        refresh();
      } catch (error) {
        if (!signal.aborted) {
          status.className = "notice error";
          status.textContent = error.message;
        }
      } finally {
        submit.disabled = false;
      }
    };
    card.append(
      mark,
      heading,
      el(
        "p",
        "برای ورود، شمارهٔ موبایل و رمز عبور حسابتان را وارد کنید.",
        "muted",
      ),
      form,
    );
    box.append(card, aside);
    parent.replaceChildren(box);
  }
}

export function protectedPage(title, description, refresh) {
  const p = page(title, description);
  loginPanel(p, refresh, title);
  return demo || getToken() ? p : null;
}
