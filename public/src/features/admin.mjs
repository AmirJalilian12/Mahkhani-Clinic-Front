import { f, formBlock } from "../shared/forms.mjs";
import { protectedPage } from "../shared/private-page.mjs";
import { el, link } from "../shared/ui.mjs";
import { icon } from "../shared/icons.mjs";

const optional = (key, label) => f(key, label, "text", false);
const terminology = [
  f("name", "نام"),
  optional("terminologySystem", "سامانهٔ کدگذاری"),
  optional("terminologyCode", "کد مرجع"),
];
const actions = {
  clinicians: {
    label: "پزشکان",
    icon: "users",
    title: "ثبت پزشک",
    path: "Clinic/clinicians",
    help: "شناسهٔ حساب (sub) را از سامانهٔ احراز هویت بگیرید. ثبت پزشک در این فرم برای او حساب کاربری یا نقش نمی‌سازد.",
    fields: [
      f("displayName", "نام پزشک"),
      optional("registrationNumber", "شمارهٔ نظام پزشکی"),
      optional("specialty", "تخصص"),
      f("accountId", "شناسهٔ حساب پزشک (sub)"),
    ],
  },
  conditions: {
    label: "بیماری‌ها",
    icon: "heart",
    title: "ثبت بیماری",
    path: "Clinic/reference/conditions",
    help: "ثبت در این بخش یک تعریف مرجع می‌سازد، نه تشخیص برای بیمار.",
    fields: terminology,
  },
  procedures: {
    label: "انواع عمل",
    icon: "clipboard",
    title: "ثبت نوع عمل",
    path: "Clinic/reference/procedures",
    help: "نوع عمل برای استفاده در فرم ثبت جراحی ایجاد می‌شود.",
    fields: terminology,
  },
  medications: {
    label: "داروها",
    icon: "pill",
    title: "ثبت دارو",
    path: "Clinic/reference/medications",
    help: "این فرم فقط قلم مرجع دارویی می‌سازد و نسخه صادر نمی‌کند.",
    fields: [
      f("genericName", "نام ژنریک"),
      optional("brandName", "نام تجاری"),
      optional("dosageForm", "شکل دارویی"),
      optional("strength", "قدرت دارو"),
    ],
  },
};

export function admin(parts, refresh) {
  const page = protectedPage(
    "پنل مدیریت مطب",
    "ثبت پزشک و اطلاعات پایهٔ مطب. API برای ثبت، نقش مدیر مطب (clinic_admin) را بررسی می‌کند.",
    refresh,
  );
  if (!page) return;
  const selected = Object.hasOwn(actions, parts[0]) ? parts[0] : "clinicians";
  const action = actions[selected];
  page.classList.add("admin-page");
  const header = el("div", null, "admin-heading");
  const headingCopy = el("div");
  const eyebrow = el("span", "مدیریت اطلاعات پایه", "eyebrow");
  eyebrow.prepend(icon("grid"));
  headingCopy.append(
    eyebrow,
    page.querySelector("h1"),
    page.querySelector("p"),
  );
  header.append(headingCopy);
  const session = page.querySelector(".session-bar");
  if (session) header.append(session);
  page.querySelector(".page-mast").replaceWith(header);
  const workspace = el("div", null, "admin-layout");
  const menu = el("nav", null, "panel admin-nav");
  menu.setAttribute("aria-label", "بخش‌های پنل مدیریت");
  menu.append(el("p", "بخش‌های مدیریت", "meta"));
  for (const [key, item] of Object.entries(actions)) {
    const entry = link(item.label, `#admin/${key}`, "btn");
    entry.prepend(icon(item.icon));
    if (key === selected) entry.setAttribute("aria-current", "page");
    menu.append(entry);
  }
  const content = el("section", null, "admin-content");
  const intro = el("div", null, "admin-content-intro");
  const mark = el("span", null, "tile-icon");
  mark.append(icon(action.icon));
  const copy = el("div");
  copy.append(el("h2", action.label), el("p", action.help, "muted"));
  intro.append(mark, copy);
  content.append(intro);
  formBlock(content, action.title, action.fields, () => action.path, {
    expanded: true,
  });
  content.append(
    el(
      "p",
      "پس از ثبت، شناسهٔ برگشتی API را برای استفاده در فرم‌های مطب بردارید.",
      "meta",
    ),
  );
  workspace.append(menu, content);
  page.append(workspace);
}
