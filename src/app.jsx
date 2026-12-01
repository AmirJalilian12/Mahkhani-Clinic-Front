import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useServices } from "./core/services.jsx";
import { Admin } from "./features/admin.jsx";
import { Clinic } from "./features/clinic.jsx";
import { Article, Education } from "./features/education.jsx";
import { Home } from "./features/home.jsx";
import { Portal } from "./features/portal.jsx";
import { Products } from "./features/products.jsx";
import { Icon } from "./shared/icon.jsx";
import { Notice } from "./shared/ui.jsx";

const routes = { home: Home, education: Education, article: Article, portal: Portal, clinic: Clinic, products: Products, admin: Admin };
const labels = { home: "خانه", education: "مرکز آموزش", portal: "پنل بیمار", clinic: "میز کار مطب", products: "کاتالوگ", admin: "مدیریت مطب" };
function subscribeToHash(listener) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}
const routeHash = () => /^#clinic\/admin(?:\/|$)/.test(location.hash)
  ? location.hash.replace(/^#clinic\/admin/, "#admin")
  : location.hash || "#home";

function Header({ selected, hash }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const compact = useSyncExternalStore(subscribeToViewport, isCompact);
  useEffect(() => setOpen(false), [hash, compact]);
  function close() {
    setOpen(false);
    toggle.current?.focus();
  }
  return <header className="masthead" onKeyDown={(event) => {
    if (event.key === "Escape" && compact && open) close();
  }}>
    <div className="wrap top">
      <a className="brand" href="#home">
        <span className="logo"><Icon name="spark" /></span>
        <span><strong>دکتر حدیث ماه‌خانی</strong><small>آموزش و مراقبت بیمار</small></span>
      </a>
      <button className="btn nav-toggle" type="button" ref={toggle} hidden={!compact}
        aria-controls="site-nav" aria-expanded={compact && open} onClick={() => setOpen(!open)}>
        <Icon name="menu" /> منو
      </button>
      <nav id="site-nav" aria-label="منوی اصلی" hidden={compact && !open}>
        {Object.entries(labels).map(([key, label]) => <a href={`#${key}`} key={key}
          aria-current={key === selected ? "page" : undefined} className={key === "admin" ? "nav-admin" : undefined}
          onClick={() => { if (compact) close(); }}>
          {key === "admin" && <Icon name="grid" />} {label}
        </a>)}
      </nav>
    </div>
  </header>;
}

const compactViewport = window.matchMedia("(max-width: 850px)");
const isCompact = () => compactViewport.matches;
function subscribeToViewport(listener) {
  compactViewport.addEventListener("change", listener);
  return () => compactViewport.removeEventListener("change", listener);
}

export function App() {
  const hash = useSyncExternalStore(subscribeToHash, routeHash);
  const [name, ...parts] = hash.slice(1).split("/");
  const route = Object.hasOwn(routes, name) ? name : "home";
  const View = routes[route];
  const { demo, session } = useServices();
  const main = useRef(null);
  const previousHash = useRef(hash);

  useEffect(() => {
    if (location.hash.startsWith("#clinic/admin") && hash.startsWith("#admin"))
      history.replaceState(null, "", hash);
    if (previousHash.current !== hash) {
      previousHash.current = hash;
      window.scrollTo(0, 0);
      (main.current?.querySelector("h1") || main.current)?.focus({ preventScroll: true });
    }
  }, [hash]);
  useEffect(() => {
    const leave = () => session.end();
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", session.checkExpiry);
    document.addEventListener("visibilitychange", session.checkExpiry);
    return () => {
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", session.checkExpiry);
      document.removeEventListener("visibilitychange", session.checkExpiry);
    };
  }, [session]);

  return <>
    <a className="skip" href="#main" onClick={(event) => { event.preventDefault(); main.current?.focus(); }}>رفتن به محتوای صفحه</a>
    <Header selected={route === "article" ? "education" : route} hash={hash} />
    <main className="wrap" id="main" tabIndex={-1} ref={main}>
      {demo && <Notice>پیش‌نمایش با دادهٔ نمونه — اطلاعات واقعی وارد نکنید.</Notice>}
      <div id="app"><View key={hash} parts={parts} /></div>
    </main>
    <footer className="wrap footer">
      <strong><Icon name="spark" /> دکتر حدیث ماه‌خانی</strong>
      <span>مطالب آموزشی جایگزین توصیهٔ پزشک نیستند.</span>
      <a href="#education">مرکز آموزش <Icon name="diagonal" /></a>
    </footer>
  </>;
}
