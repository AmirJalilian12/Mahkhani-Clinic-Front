import { useEffect, useRef, useState } from "react";
import { useServices, useSession } from "../core/services.jsx";
import { Icon } from "./icon.jsx";
import { Notice, Page } from "./ui.jsx";

const sessionMessages = {
  expired: "نشست شما منقضی شده است. دوباره وارد شوید.",
  rejected: "نشست معتبر نیست. دوباره وارد شوید.",
  logout: "از حساب خارج شدید.",
};

function LoginPanel({ title, reason }) {
  const { api } = useServices();
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState(null);
  const pending = useRef(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const { mobile, password } = Object.fromEntries(new FormData(form));
    form.elements.namedItem("password").value = "";
    setShow(false);
    const operation = new AbortController();
    pending.current = operation;
    setStatus({ kind: "loading", text: "در حال ورود…" });
    try {
      await api.signIn(mobile, password, operation.signal);
    } catch (error) {
      if (!operation.signal.aborted) setStatus({ kind: "error", text: error.message });
    } finally {
      pending.current = null;
    }
  }

  const busy = status?.kind === "loading";
  return <section className="page">
    <div className="auth-shell">
      <div className="auth-card">
        <span className="tile-icon"><Icon name="lock" /></span>
        <h1 tabIndex={-1}>{title}</h1>
        <p className="muted">برای ورود، شمارهٔ موبایل و رمز عبور حسابتان را وارد کنید.</p>
        <form method="post" onSubmit={submit}>
          <div className="auth-field">
            <label htmlFor="login-mobile"><span>شماره موبایل</span></label>
            <input id="login-mobile" name="mobile" type="tel" autoComplete="username"
              maxLength={32} dir="ltr" inputMode="tel" placeholder="09xxxxxxxxx" required />
          </div>
          <div className="auth-field">
            <label htmlFor="login-password"><span>رمز عبور</span></label>
            <div className="password-row">
              <input id="login-password" name="password" type={show ? "text" : "password"}
                autoComplete="current-password" maxLength={128} dir="ltr" required />
              <button className="btn password-toggle" type="button" aria-label="نمایش رمز ورود"
                aria-pressed={show} onClick={() => setShow(!show)}>
                <Icon name="eye" /> {show ? "پنهان‌کردن" : "نمایش"}
              </button>
            </div>
          </div>
          <button className="btn primary" type="submit" disabled={busy}>ورود <Icon name="arrow" /></button>
          {status ? <Notice kind={status.kind}>{status.text}</Notice>
            : reason && <Notice kind={reason === "logout" ? "success" : "error"}>{sessionMessages[reason]}</Notice>}
        </form>
      </div>
      <div className="auth-aside">
        <span className="eyebrow"><Icon name="pulse" /> آموزش و مراقبت بیمار</span>
        <p>دکتر حدیث ماه‌خانی</p>
        <img src="/assets/continuum.svg" alt="" />
      </div>
    </div>
  </section>;
}

function SessionBar() {
  const { demo, session } = useServices();
  if (demo) return null;
  return <section className="session-bar">
    <span><Icon name="lock" /> وارد شده‌اید.</span>
    <button className="btn" type="button" onClick={() => session.end("logout")}><Icon name="logout" /> خروج</button>
  </section>;
}

export function PrivatePage({ title, description, layout, children }) {
  const { demo } = useServices();
  const { authenticated, reason } = useSession();
  if (!demo && !authenticated) return <LoginPanel title={title} reason={reason} />;
  if (layout === "admin") return <section className="page admin-page">
    <header className="admin-heading">
      <div>
        <span className="eyebrow"><Icon name="grid" /> مدیریت اطلاعات پایه</span>
        <h1 tabIndex={-1}>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      <SessionBar />
    </header>
    {children}
  </section>;
  return <Page title={title} description={description}>
    <SessionBar />
    {children}
  </Page>;
}
