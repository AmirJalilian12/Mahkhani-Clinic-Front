import { useState } from "react";
import { enumOptions, modes, stages, statuses } from "../shared/format.mjs";
import { FormBlock, f, id } from "../shared/forms.jsx";
import { Collection, FilterBar, Select } from "../shared/lists.jsx";
import { PrivatePage } from "../shared/private-page.jsx";
import { Appointment, Tabs } from "../shared/ui.jsx";

const choices = { schedule: "پذیرش و نوبت‌دهی", care: "ویزیت و مراقبت" };
const scheduleForms = [
  {
    title: "پذیرش بیمار و ایجاد پرونده", endpoint: "Clinic/patients",
    fields: [f("givenName", "نام"), f("familyName", "نام خانوادگی"),
      f("dateOfBirth", "تاریخ تولد (میلادی)", "date", false), f("phoneNumber", "شماره تماس", "tel", false)],
  },
  {
    title: "صدور کد اتصال حساب", endpoint: (x) => `Clinic/patients/${x._id}/account-invitation`,
    fields: [id("شناسهٔ بیمار"), f("accountId", "شناسهٔ تأییدشدهٔ حساب (sub)")],
  },
  {
    title: "ثبت نوبت", endpoint: "Clinic/appointments", refresh: true,
    fields: [f("patientId", "شناسهٔ بیمار", "number"), f("clinicianId", "شناسهٔ پزشک", "number"),
      f("mode", "نوع نوبت", "enum", true, enumOptions(modes)),
      f("startsAt", "شروع (میلادی، ساعت محلی)", "datetime-local"), f("endsAt", "پایان (میلادی، ساعت محلی)", "datetime-local")],
  },
  {
    title: "لغو نوبت", endpoint: (x) => `Clinic/appointments/${x._id}/cancel`, refresh: true,
    fields: [id("شناسهٔ نوبت"), f("reason", "دلیل لغو", "textarea")],
  },
];

function Schedule() {
  const [filters, setFilters] = useState({});
  const [revision, setRevision] = useState(0);
  return <>
    {scheduleForms.map(({ refresh, ...form }) => <FormBlock key={form.title} {...form}
      onSuccess={refresh ? () => setRevision((value) => value + 1) : undefined} />)}
    <h2>فهرست نوبت‌ها</h2>
    <FilterBar search={false} onFilter={setFilters}>
      <label><span>شناسهٔ بیمار</span><input type="number" name="patientId" dir="ltr" min="1" /></label>
      <label><span>وضعیت</span><Select name="status" options={enumOptions(statuses)} placeholder="همه" /></label>
    </FilterBar>
    <Collection path="Clinic/appointments" filters={filters} auth revision={revision}
      renderItem={(row) => <Appointment key={row.appointment.id} appointment={row.appointment} patientId={row.patientId} />} />
  </>;
}

const medFields = [
  f("medicationId", "شناسهٔ دارو", "number"), f("doseAmount", "مقدار مصرف", "number", false),
  f("doseUnit", "واحد مصرف", "text", false), f("route", "روش مصرف", "text", false),
  f("frequency", "دفعات مصرف", "text", false), f("startsOn", "تاریخ شروع", "date", false),
  f("endsOn", "تاریخ پایان", "date", false), f("directions", "دستور مصرف", "textarea"),
];
const careForms = [
  {
    title: "ثبت ویزیت", endpoint: (x) => `Clinic/appointments/${x._id}/encounters`,
    fields: [id("شناسهٔ نوبت"), f("startedAt", "شروع (میلادی، ساعت محلی)", "datetime-local"),
      f("endedAt", "پایان (میلادی، ساعت محلی)", "datetime-local")],
  },
  {
    title: "امضای یادداشت بالینی", endpoint: (x) => `Clinic/encounters/${x._id}/notes`,
    fields: [id("شناسهٔ ویزیت"), f("assessment", "ارزیابی", "textarea"), f("plan", "برنامهٔ درمان", "textarea", false),
      f("amendsNoteId", "شناسهٔ یادداشت قبلی برای اصلاح", "number", false)],
  },
  {
    title: "ثبت عمل", endpoint: (x) => `Clinic/encounters/${x._id}/surgeries`,
    fields: [id("شناسهٔ ویزیت"), f("procedureDefinitionId", "شناسهٔ نوع عمل", "number"),
      f("scheduledAt", "زمان برنامه‌ریزی (میلادی)", "datetime-local", false),
      f("performedAt", "زمان انجام (میلادی)", "datetime-local", false),
      f("facilityName", "مرکز درمانی", "text", false), f("operativeReport", "گزارش عمل", "textarea", false)],
  },
  {
    title: "صدور نسخه", endpoint: (x) => `Clinic/encounters/${x._id}/prescriptions`,
    fields: [id("شناسهٔ ویزیت")], itemFields: medFields,
  },
  {
    title: "صدور دستور مراقبت", endpoint: (x) => `Clinic/surgeries/${x._id}/instructions`,
    fields: [id("شناسهٔ عمل"), f("stage", "مرحله", "enum", true, enumOptions(stages)),
      f("title", "عنوان"), f("instructions", "متن دستور", "textarea")],
  },
  ...[["prescriptions", "نسخه"], ["instructions", "دستور مراقبت"]].map(([route, label]) => ({
    title: `تنظیم اشتراک ${label} با بیمار`, endpoint: (x) => `Clinic/${route}/${x._id}/patient-sharing`, method: "PUT",
    fields: [id(`شناسهٔ ${label}`), f("share", "وضعیت اشتراک", "bool", true, [["true", "اشتراک با بیمار"], ["false", "توقف اشتراک"]])],
  })),
];

export function Clinic({ parts }) {
  const tab = Object.hasOwn(choices, parts[0]) ? parts[0] : "schedule";
  return <PrivatePage title="میز کار مطب"
    description="فقط کارکنان مجاز می‌توانند عملیات مربوط به نقش خود را انجام دهند. شناسه‌ها را از نتیجهٔ ثبت یا فهرست نوبت‌ها بردارید.">
    <Tabs base="clinic" choices={choices} selected={tab} />
    {tab === "schedule" ? <Schedule /> : careForms.map((form) => <FormBlock key={form.title} {...form} />)}
  </PrivatePage>;
}
