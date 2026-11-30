export const num = new Intl.NumberFormat("fa-IR");
export const date = (s, time = true) =>
  !s || !Number.isFinite(Date.parse(s))
    ? "—"
    : new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "medium",
        ...(time ? { timeStyle: "short" } : { timeZone: "UTC" }),
      }).format(new Date(s));
export const kinds = [
  "",
  "آموزش عمومی",
  "راهنمای بیماری",
  "آشنایی با عمل",
  "پیش از عمل",
  "پس از عمل",
  "راهنمای دارو",
];
export const stages = ["", "پیش از عمل", "پس از عمل", "پیگیری"];
export const modes = ["", "حضوری", "غیرحضوری"];
export const statuses = [
  "",
  "درخواست‌شده",
  "تأییدشده",
  "انجام‌شده",
  "لغوشده",
  "عدم مراجعه",
];
