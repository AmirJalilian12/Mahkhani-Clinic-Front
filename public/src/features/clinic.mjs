import {
  el,
  link,
  filters,
  select,
  labeled,
  filterSubmit,
} from "../shared/ui.mjs";
import { modes, stages, statuses } from "../shared/format.mjs";
import { cards } from "../shared/lists.mjs";
import { formBlock, id, f } from "../shared/forms.mjs";
import { appt } from "../shared/appointment.mjs";
import { protectedPage } from "../shared/private-page.mjs";
const medFields = [
  f("medicationId", "شناسهٔ دارو", "number"),
  f("doseAmount", "مقدار مصرف", "number", false),
  f("doseUnit", "واحد مصرف", "text", false),
  f("route", "روش مصرف", "text", false),
  f("frequency", "دفعات مصرف", "text", false),
  f("startsOn", "تاریخ شروع", "date", false),
  f("endsOn", "تاریخ پایان", "date", false),
  f("directions", "دستور مصرف", "textarea"),
];
export function clinic(parts, refreshSession) {
  const p = protectedPage(
    "میز کار مطب",
    "فقط کارکنان مجاز می‌توانند عملیات مربوط به نقش خود را انجام دهند. شناسه‌ها را از نتیجهٔ ثبت یا فهرست نوبت‌ها بردارید.",
    refreshSession,
  );
  if (!p) return;
  const sections = { schedule: "پذیرش و نوبت‌دهی", care: "ویزیت و مراقبت" };
  const tab = Object.hasOwn(sections, parts[0]) ? parts[0] : "schedule";
  const nav = el("div", null, "toolbar");
  for (const [k, label] of Object.entries(sections)) {
    const a = link(label, `#clinic/${k}`, `btn${k === tab ? " primary" : ""}`);
    if (k === tab) a.setAttribute("aria-current", "page");
    nav.append(a);
  }
  p.append(nav);
  const add = (title, fields, path, opts) =>
    formBlock(
      p,
      title,
      fields,
      typeof path === "string" ? () => path : path,
      opts,
    );
  if (tab === "schedule") {
    let refresh;
    add(
      "پذیرش بیمار و ایجاد پرونده",
      [
        f("givenName", "نام"),
        f("familyName", "نام خانوادگی"),
        f("dateOfBirth", "تاریخ تولد (میلادی)", "date", false),
        f("phoneNumber", "شماره تماس", "tel", false),
      ],
      "Clinic/patients",
    );
    add(
      "صدور کد اتصال حساب",
      [id("شناسهٔ بیمار"), f("accountId", "شناسهٔ تأییدشدهٔ حساب (sub)")],
      (x) => `Clinic/patients/${x._id}/account-invitation`,
    );
    add(
      "ثبت نوبت",
      [
        f("patientId", "شناسهٔ بیمار", "number"),
        f("clinicianId", "شناسهٔ پزشک", "number"),
        f(
          "mode",
          "نوع نوبت",
          "enum",
          true,
          modes.slice(1).map((x, i) => [i + 1, x]),
        ),
        f("startsAt", "شروع (میلادی، ساعت محلی)", "datetime-local"),
        f("endsAt", "پایان (میلادی، ساعت محلی)", "datetime-local"),
      ],
      "Clinic/appointments",
      { onSuccess: () => refresh() },
    );
    add(
      "لغو نوبت",
      [id("شناسهٔ نوبت"), f("reason", "دلیل لغو", "textarea")],
      (x) => `Clinic/appointments/${x._id}/cancel`,
      { onSuccess: () => refresh() },
    );
    p.append(el("h2", "فهرست نوبت‌ها"));
    const { form } = filters(p, { search: false });
    const n = el("input");
    n.type = "number";
    n.min = "1";
    const status = select(
      statuses.slice(1).map((x, i) => [i + 1, x]),
      "همه",
    );
    form.append(labeled("شناسهٔ بیمار", n), labeled("وضعیت", status));
    refresh = cards(
      p,
      "Clinic/appointments",
      (r) => appt(r.appointment, r.patientId),
      {
        auth: true,
        makeQuery: () => ({
          ...(n.value && { patientId: n.value }),
          ...(status.value && { status: status.value }),
        }),
      },
    );
    filterSubmit(form, refresh);
  } else if (tab === "care") {
    add(
      "ثبت ویزیت",
      [
        id("شناسهٔ نوبت"),
        f("startedAt", "شروع (میلادی، ساعت محلی)", "datetime-local"),
        f("endedAt", "پایان (میلادی، ساعت محلی)", "datetime-local"),
      ],
      (x) => `Clinic/appointments/${x._id}/encounters`,
    );
    add(
      "امضای یادداشت بالینی",
      [
        id("شناسهٔ ویزیت"),
        f("assessment", "ارزیابی", "textarea"),
        f("plan", "برنامهٔ درمان", "textarea", false),
        f("amendsNoteId", "شناسهٔ یادداشت قبلی برای اصلاح", "number", false),
      ],
      (x) => `Clinic/encounters/${x._id}/notes`,
    );
    add(
      "ثبت عمل",
      [
        id("شناسهٔ ویزیت"),
        f("procedureDefinitionId", "شناسهٔ نوع عمل", "number"),
        f("scheduledAt", "زمان برنامه‌ریزی (میلادی)", "datetime-local", false),
        f("performedAt", "زمان انجام (میلادی)", "datetime-local", false),
        f("facilityName", "مرکز درمانی", "text", false),
        f("operativeReport", "گزارش عمل", "textarea", false),
      ],
      (x) => `Clinic/encounters/${x._id}/surgeries`,
    );
    add(
      "صدور نسخه",
      [id("شناسهٔ ویزیت")],
      (x) => `Clinic/encounters/${x._id}/prescriptions`,
      { itemFields: medFields },
    );
    add(
      "صدور دستور مراقبت",
      [
        id("شناسهٔ عمل"),
        f(
          "stage",
          "مرحله",
          "enum",
          true,
          stages.slice(1).map((x, i) => [i + 1, x]),
        ),
        f("title", "عنوان"),
        f("instructions", "متن دستور", "textarea"),
      ],
      (x) => `Clinic/surgeries/${x._id}/instructions`,
    );
    for (const [path, label] of [
      ["prescriptions", "نسخه"],
      ["instructions", "دستور مراقبت"],
    ])
      add(
        `تنظیم اشتراک ${label} با بیمار`,
        [
          id(`شناسهٔ ${label}`),
          f("share", "وضعیت اشتراک", "bool", true, [
            ["true", "اشتراک با بیمار"],
            ["false", "توقف اشتراک"],
          ]),
        ],
        (x) => `Clinic/${path}/${x._id}/patient-sharing`,
        { method: "PUT" },
      );
  }
}
