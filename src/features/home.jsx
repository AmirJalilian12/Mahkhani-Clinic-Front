import { useState } from "react";
import { useRequest, useServices } from "../core/services.jsx";
import { Icon } from "../shared/icon.jsx";
import { Notice } from "../shared/ui.jsx";

function Edition({ children }) {
  return <span className="edition-label"><span /> {children}</span>;
}

const access = [
  ["education", "book", "۰۱", "مرکز آموزش", "موضوع‌های مرتبط با بیماری‌ها، جراحی و مراقبت را بر اساس نیازتان پیدا کنید.", "خواندن مطالب"],
  ["portal", "heart", "۰۲", "پنل بیمار", "نوبت‌ها، نسخه‌ها و دستورهای مراقبتی به‌اشتراک‌گذاشته‌شده را مرور کنید.", "ورود به پنل"],
  ["clinic", "clinic", "۰۳", "میز کار مطب", "فضای پذیرش، نوبت‌دهی و ثبت مراقبت برای کارکنان مجاز مطب.", "باز کردن میز کار"],
];

function ConnectionPanel() {
  const [revision, setRevision] = useState(0);
  const { status, data, message } = useRequest("Education/topics?pageIndex=1&pageSize=1", { revision });
  return <details className="connection-panel">
    <summary>وضعیت اتصال به سامانه</summary>
    {status === "loading" ? <Notice kind="loading">در حال بررسی اتصال به API…</Notice>
      : status === "error" ? <Notice kind="error">{message}</Notice>
      : Array.isArray(data?.result) ? <Notice kind="success">متصل به API؛ فهرست موضوع‌های آموزش از بک‌اند دریافت شد.</Notice>
      : <Notice kind="error">پاسخ API آموزش با ساختار مورد انتظار مطابقت ندارد.</Notice>}
    <div className="actions"><button className="btn" type="button" disabled={status === "loading"}
      onClick={() => setRevision(revision + 1)}>بررسی دوباره</button></div>
  </details>;
}

export function Home() {
  const { demo } = useServices();
  return <>
    <section className="hero editorial-hero" aria-labelledby="home-title">
      <div className="hero-copy">
        <Edition>راهنمای بیمار · پیش و پس از جراحی</Edition>
        <h1 id="home-title" tabIndex={-1}>آگاهانه آماده شوید،<br /><em>گام‌به‌گام مراقبت کنید.</em></h1>
        <p>راهنماهای پیش و پس از عمل را بخوانید و نوبت‌ها، نسخه‌ها و دستورهای مراقبتی‌تان را در پنل بیمار دنبال کنید.</p>
        <div className="actions">
          <a className="btn primary" href="#education">مرکز آموزش <Icon name="arrow" /></a>
          <a className="btn" href="#portal"><Icon name="lock" /> ورود به پنل بیمار</a>
        </div>
        <div className="hero-index" aria-hidden="true"><span>آمادگی</span><i /><span>جراحی</span><i /><span>مراقبت</span></div>
      </div>
      <div className="hero-visual" aria-hidden="true">
        <img src="/assets/continuum.svg" alt="" width="660" height="620" fetchPriority="high" />
        <div className="art-index"><span>مسیر مراقبت</span><Icon name="spark" /></div>
        <span className="art-tag art-tag-top"><Icon name="book" /> پیش از عمل</span>
        <span className="art-tag art-tag-bottom"><Icon name="heart" /> پس از عمل</span>
        <span className="art-caption">آمادگی <b /> بهبودی</span>
      </div>
    </section>
    <section className="home-links" aria-labelledby="quick-title">
      <div className="section-intro">
        <div><Edition>دسترسی سریع</Edition><h2 id="quick-title">مسیرتان را انتخاب کنید.</h2></div>
        <p>سه راه برای دسترسی به آموزش، پیگیری درمان و خدمات مطب.</p>
      </div>
      <div className="grid access-grid">
        {access.map(([route, icon, number, title, text, label]) => <a className="card access-card" href={`#${route}`} key={route}>
          <Icon name={icon} className="card-atlas" />
          <div className="access-top"><span className="tile-icon"><Icon name={icon} /></span><span className="access-num" aria-hidden="true">{number} /</span></div>
          <h3>{title}</h3><p>{text}</p><span className="more">{label} <Icon name="diagonal" /></span>
        </a>)}
      </div>
    </section>
    <section className="orientation" aria-labelledby="orientation-title">
      <div>
        <Edition>راهنمای استفاده</Edition><h2 id="orientation-title">دنبال چه می‌گردید؟</h2>
        <p>اگر اولین بار است وارد سامانه می‌شوید، از اینجا مسیر مناسب را پیدا کنید.</p>
      </div>
      <div className="orientation-list">
        <details><summary>برای خواندن مطالب آموزشی باید وارد شوم؟</summary><p>خیر. برای خواندن مطالب منتشرشده، مستقیم به <a href="#education">مرکز آموزش</a> بروید.</p></details>
        <details><summary>نوبت‌ها و دستورهای مراقبتی کجا هستند؟</summary><p>پس از ورود به <a href="#portal">پنل بیمار</a>، مواردی را که مطب با شما به اشتراک گذاشته می‌بینید.</p></details>
        <details><summary>کارکنان و مدیر مطب از کجا وارد شوند؟</summary><p>برای پذیرش و نوبت‌دهی، <a href="#clinic">میز کار مطب</a> را باز کنید. بخش <a href="#admin">مدیریت مطب</a> برای ثبت اطلاعات پایه است و دسترسی مدیر می‌خواهد.</p></details>
      </div>
    </section>
    {!demo && <ConnectionPanel />}
  </>;
}
