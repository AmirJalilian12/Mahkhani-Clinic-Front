import { useEffect, useRef, useState } from "react";
import { useServices } from "../core/services.jsx";
import { num, date } from "./format.mjs";
import { Select } from "./lists.jsx";
import { Notice } from "./ui.jsx";

export const f = (key, label, type = "text", required = true, options) => ({ key, label, type, required, options });
export const id = (label) => f("_id", label, "number");

function Field({ spec, name = spec.key }) {
  const { type, key, required, options, label } = spec;
  return <label className={type === "textarea" ? "wide" : undefined}>
    <span>{label}</span>
    {options ? <Select options={options} placeholder="انتخاب کنید" name={name} required={required} />
      : type === "textarea" ? <textarea name={name} required={required} />
      : <input name={name} type={type} required={required}
          dir={["date", "datetime-local", "number"].includes(type) || ["code", "accountId", "phoneNumber"].includes(key) ? "ltr" : undefined}
          min={type === "number" ? (key === "doseAmount" ? "0.000001" : "1") : undefined}
          step={type === "number" ? (key === "doseAmount" ? "any" : "1") : undefined} />}
  </label>;
}

function readFields(form, fields, prefix = "") {
  return Object.fromEntries(fields.map((field) => {
    const raw = String(form.get(prefix + field.key) || "").trim();
    if (!raw) {
      if (field.required) throw new Error(`«${field.label}» را وارد کنید.`);
      return [field.key, null];
    }
    switch (field.type) {
      case "bool": return [field.key, raw === "true"];
      case "number":
      case "enum": return [field.key, Number(raw)];
      case "datetime-local": return [field.key, new Date(raw).toISOString()];
      default: return [field.key, raw];
    }
  }));
}

export function FormBlock({ title, fields, endpoint, method = "POST", itemFields, onSuccess, expanded }) {
  const { api, demo } = useServices();
  const [rows, setRows] = useState([0]);
  const [status, setStatus] = useState(null);
  const nextRow = useRef(1);
  const pending = useRef(null);
  const detailsRef = useRef(null);
  useEffect(() => {
    if (expanded && detailsRef.current) detailsRef.current.open = true;
    return () => pending.current?.abort();
  }, [expanded]);

  async function submit(event) {
    event.preventDefault();
    if (demo || pending.current) return;
    const form = event.currentTarget;
    const operation = new AbortController();
    pending.current = operation;
    setStatus({ kind: "loading", text: "در حال ارسال…" });
    try {
      const data = new FormData(form);
      const inputs = readFields(data, fields);
      const body = Object.fromEntries(Object.entries(inputs).filter(([key]) => !key.startsWith("_")));
      if (itemFields) body.items = rows.map((row) => readFields(data, itemFields, `${row}.`));
      const result = await api.request(typeof endpoint === "function" ? endpoint(inputs) : endpoint,
        { method, body, auth: true, signal: operation.signal });
      if (operation.signal.aborted) return;
      form.reset();
      setRows([0]);
      setStatus({ kind: "success", text: "عملیات انجام شد.", result });
      onSuccess?.();
    } catch (error) {
      if (!operation.signal.aborted && error.name !== "AbortError")
        setStatus({ kind: "error", text: error.message });
    } finally {
      pending.current = null;
    }
  }

  const { result } = status || {};
  const busy = status?.kind === "loading";
  return <details ref={detailsRef}>
    <summary>{title}</summary>
    <form method="post" onSubmit={submit}>
      <fieldset className="form-fields" disabled={busy}>
        <div className="fields">{fields.map((spec) => <Field key={spec.key} spec={spec} />)}</div>
        {itemFields && <>
          <div className="spacer">{rows.map((row) => <fieldset className="fields panel" key={row}>
            <legend>قلم دارو</legend>
            {itemFields.map((spec) => <Field key={spec.key} spec={spec} name={`${row}.${spec.key}`} />)}
            <button className="btn" type="button" disabled={rows.length <= 1}
              onClick={() => setRows(rows.filter((key) => key !== row))}>حذف قلم</button>
          </fieldset>)}</div>
          <button className="btn" type="button" onClick={() => {
            const key = nextRow.current++;
            setRows([...rows, key]);
          }}>افزودن قلم دارو</button>{" "}
        </>}
        <button type="submit" className="btn primary" disabled={demo}>{demo ? "ثبت در پیش‌نمایش غیرفعال است" : "ثبت"}</button>
      </fieldset>
      {status && <Notice kind={status.kind}>
        {status.text}
        {result?.id != null && <div>شناسه: {num.format(result.id)}</div>}
        {result?.medicalRecordId != null && <div>شناسهٔ بیمار: {num.format(result.patientId)} | شناسهٔ پرونده: {num.format(result.medicalRecordId)}</div>}
        {result?.appointment && <div>شناسهٔ نوبت: {num.format(result.appointment.id)}</div>}
        {result?.code && <><div>کد را فقط از کانال محرمانه برای بیمار بفرستید.</div>
          <code className="code">{result.code}</code><div>اعتبار تا {date(result.expiresAt)}</div></>}
      </Notice>}
    </form>
  </details>;
}
