import { date, modes, num, statuses } from "./format.mjs";

export function Notice({ kind = "", children }) {
  return <div className={`notice ${kind}`} role={kind === "error" ? "alert" : "status"}>{children}</div>;
}

export function Page({ title, description, children }) {
  return <section className="page">
    <header className="page-mast">
      <h1 tabIndex={-1}>{title}</h1>
      <p className="muted">{description}</p>
    </header>
    {children}
  </section>;
}

export function Card({ title, description, badge, image, children }) {
  return <article className="card">
    {image}
    {badge && <span className="eyebrow">{badge}</span>}
    <h3>{title}</h3>
    {description && <p className="text">{description}</p>}
    {children}
  </article>;
}

export function Appointment({ appointment: a, patientId }) {
  return <Card title={a.clinicianName} description={`${date(a.startsAt)} تا ${date(a.endsAt)}`} badge={statuses[a.status]}>
    <p className="meta">نوبت {num.format(a.id)} • {modes[a.mode] || "—"}{patientId != null ? ` • بیمار ${num.format(patientId)}` : ""}</p>
  </Card>;
}

export function Tabs({ base, choices, selected }) {
  return <nav className="toolbar" aria-label="بخش‌های این پنل">
    {Object.entries(choices).map(([key, label]) => <a key={key} href={`#${base}/${key}`}
      className={`btn${key === selected ? " primary" : ""}`} aria-current={key === selected ? "page" : undefined}>{label}</a>)}
  </nav>;
}

export function safeUrl(raw, external = false) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const url = new URL(raw, location.href);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password &&
      (external || url.origin === location.origin) ? url : null;
  } catch {
    return null;
  }
}

export function routeSegment(raw) {
  try {
    const value = decodeURIComponent(raw || "");
    return value && !/[\\/]/.test(value) && value !== "." && value !== ".." ? encodeURIComponent(value) : null;
  } catch {
    return null;
  }
}
