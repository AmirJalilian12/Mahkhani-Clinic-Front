import { FormBlock, f } from "../shared/forms.jsx";
import { Icon } from "../shared/icon.jsx";
import { PrivatePage } from "../shared/private-page.jsx";

const optional = (key, label) => f(key, label, "text", false);
const terminology = [f("name", "نام"), optional("terminologySystem", "سامانهٔ کدگذاری"), optional("terminologyCode", "کد مرجع")];
const actions = {
  clinicians: {
    label: "پزشکان", icon: "users", title: "ثبت پزشک", endpoint: "Clinic/clinicians",
    help: "شناسهٔ حساب (sub) را از سامانهٔ احراز هویت بگیرید. ثبت پزشک در این فرم برای او حساب کاربری یا نقش نمی‌سازد.",
    fields: [f("displayName", "نام پزشک"), optional("registrationNumber", "شمارهٔ نظام پزشکی"),
      optional("specialty", "تخصص"), f("accountId", "شناسهٔ حساب پزشک (sub)")],
  },
  conditions: {
    label: "بیماری‌ها", icon: "heart", title: "ثبت بیماری", endpoint: "Clinic/reference/conditions",
    help: "ثبت در این بخش یک تعریف مرجع می‌سازد، نه تشخیص برای بیمار.", fields: terminology,
  },
  procedures: {
    label: "انواع عمل", icon: "clipboard", title: "ثبت نوع عمل", endpoint: "Clinic/reference/procedures",
    help: "نوع عمل برای استفاده در فرم ثبت جراحی ایجاد می‌شود.", fields: terminology,
  },
  medications: {
    label: "داروها", icon: "pill", title: "ثبت دارو", endpoint: "Clinic/reference/medications",
    help: "این فرم فقط قلم مرجع دارویی می‌سازد و نسخه صادر نمی‌کند.",
    fields: [f("genericName", "نام ژنریک"), optional("brandName", "نام تجاری"),
      optional("dosageForm", "شکل دارویی"), optional("strength", "قدرت دارو")],
  },
};

export function Admin({ parts }) {
  const selected = Object.hasOwn(actions, parts[0]) ? parts[0] : "clinicians";
  const { label, icon, help, title, fields, endpoint } = actions[selected];
  return <PrivatePage title="پنل مدیریت مطب" layout="admin"
    description="ثبت پزشک و اطلاعات پایهٔ مطب. برای ثبت، API نقش مدیر مطب (clinic_admin) را بررسی می‌کند.">
    <div className="admin-layout">
      <nav className="panel admin-nav" aria-label="بخش‌های پنل مدیریت">
        <p className="meta">بخش‌های مدیریت</p>
        {Object.entries(actions).map(([key, action]) => <a className="btn" key={key} href={`#admin/${key}`}
          aria-current={key === selected ? "page" : undefined}><Icon name={action.icon} /> {action.label}</a>)}
      </nav>
      <section className="admin-content">
        <div className="admin-content-intro">
          <span className="tile-icon"><Icon name={icon} /></span>
          <div><h2>{label}</h2><p className="muted">{help}</p></div>
        </div>
        <FormBlock title={title} fields={fields} endpoint={endpoint} expanded />
        <p className="meta">پس از ثبت، شناسهٔ برگشتی API را برای استفاده در فرم‌های مطب بردارید.</p>
      </section>
    </div>
  </PrivatePage>;
}
