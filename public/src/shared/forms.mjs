import { api } from "../core/api.mjs";
import { demo, routeSignal } from "../core/session.mjs";
import { date, num } from "./format.mjs";
import { el, btn, notice, select, labeled } from "./ui.mjs";
export const f = (key, label, type = "text", required = true, opts) => ({
  key,
  label,
  type,
  required,
  opts,
});
function field(spec) {
  let input = spec.opts
    ? select(spec.opts, "انتخاب کنید")
    : el(spec.type === "textarea" ? "textarea" : "input");
  if (!spec.opts && spec.type !== "textarea") input.type = spec.type;
  input.required = spec.required;
  input.dataset.key = spec.key;
  if (spec.type === "number") {
    input.step = spec.key === "doseAmount" ? "any" : "1";
    input.min = spec.key === "doseAmount" ? "0.000001" : "1";
  }
  if (
    ["date", "datetime-local", "number"].includes(spec.type) ||
    ["code", "accountId", "phoneNumber"].includes(spec.key)
  )
    input.dir = "ltr";
  const label = labeled(spec.label, input);
  if (spec.type === "textarea") label.className = "wide";
  return [label, input];
}
export function formBlock(
  parent,
  title,
  fields,
  endpoint,
  { method = "POST", itemFields, onSuccess, expanded = false } = {},
) {
  const d = el("details");
  d.open = expanded;
  const form = el("form"),
    grid = el("div", null, "fields"),
    response = el("div");
  const controls = fields.map((s) => {
    const [l, i] = field(s);
    grid.append(l);
    return [s, i];
  });
  form.append(grid);
  const rowList = [];
  if (itemFields) {
    const wrapper = el("div", null, "spacer");
    const add = () => {
      const group = el("fieldset", null, "fields panel");
      group.append(el("legend", "قلم دارو"));
      const list = itemFields.map((s) => {
        const [l, i] = field(s);
        group.append(l);
        return [s, i];
      });
      const remove = btn("حذف قلم", () => {
        if (rowList.length > 1) {
          rowList.splice(rowList.indexOf(list), 1);
          group.remove();
        }
      });
      group.append(remove);
      rowList.push(list);
      wrapper.append(group);
    };
    form.append(wrapper, btn("افزودن قلم دارو", add));
    add();
  }
  const submit = el(
    "button",
    demo ? "ثبت در پیش‌نمایش غیرفعال است" : "ثبت",
    "btn primary",
  );
  submit.disabled = demo;
  form.append(submit, response);
  d.append(el("summary", title), form);
  parent.append(d);
  const value = (s, i) => {
    const v = i.value.trim();
    if (!v) {
      if (s.required) throw new Error(`«${s.label}» را وارد کنید.`);
      return null;
    }
    if (s.type === "bool") return v === "true";
    if (s.type === "number" || s.type === "enum") return Number(v);
    if (s.type === "datetime-local") return new Date(v).toISOString();
    return v;
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (demo) return;
    submit.disabled = true;
    response.replaceChildren(notice("در حال ارسال…", "loading"));
    const signal = routeSignal();
    try {
      const body = Object.fromEntries(
        controls.map(([s, i]) => [s.key, value(s, i)]),
      );
      for (const k of Object.keys(body)) if (k.startsWith("_")) delete body[k];
      if (itemFields)
        body.items = rowList.map((row) =>
          Object.fromEntries(row.map(([s, i]) => [s.key, value(s, i)])),
        );
      const ids = Object.fromEntries(
        controls
          .filter(([s]) => s.key.startsWith("_"))
          .map(([s, i]) => [s.key, value(s, i)]),
      );
      const data = await api(endpoint(ids), {
        auth: true,
        method,
        body,
        signal,
      });
      if (signal.aborted) return;
      const message = notice("عملیات انجام شد.", "success");
      if (data?.id != null)
        message.append(el("div", `شناسه: ${num.format(data.id)}`));
      if (data?.medicalRecordId != null)
        message.append(
          el(
            "div",
            `شناسهٔ بیمار: ${num.format(data.patientId)} | شناسهٔ پرونده: ${num.format(data.medicalRecordId)}`,
          ),
        );
      if (data?.appointment)
        message.append(
          el("div", `شناسهٔ نوبت: ${num.format(data.appointment.id)}`),
        );
      if (data?.code)
        message.append(
          el("div", "کد را فقط از کانال محرمانه برای بیمار بفرستید."),
          el("code", data.code, "code"),
          el("div", `اعتبار تا ${date(data.expiresAt)}`),
        );
      response.replaceChildren(message);
      form.reset();
      onSuccess?.();
    } catch (err) {
      if (!signal.aborted)
        response.replaceChildren(notice(err.message, "error"));
    } finally {
      submit.disabled = false;
    }
  };
}
export const id = (label) => f("_id", label, "number");
