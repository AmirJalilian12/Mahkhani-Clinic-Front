export const num = new Intl.NumberFormat("fa-IR");
const dateTime = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" });
const dateOnly = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeZone: "UTC" });
export const date = (s, time = true) => !s || !Number.isFinite(Date.parse(s))
  ? "—" : (time ? dateTime : dateOnly).format(new Date(s));

export const kinds = ["", "آموزش عمومی", "راهنمای بیماری", "آشنایی با عمل", "پیش از عمل", "پس از عمل", "راهنمای دارو"];
export const stages = ["", "پیش از عمل", "پس از عمل", "پیگیری"];
export const modes = ["", "حضوری", "غیرحضوری"];
export const statuses = ["", "درخواست‌شده", "تأییدشده", "انجام‌شده", "لغوشده", "عدم مراجعه"];
export const enumOptions = (labels) => labels.slice(1).map((label, index) => [index + 1, label]);
