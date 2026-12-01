import { useState } from "react";
import { useRequest } from "../core/services.jsx";
import { num } from "./format.mjs";
import { Notice } from "./ui.jsx";

const pageSize = 12;

export function Select({ options, placeholder, ...props }) {
  return <select defaultValue="" {...props}>
    <option value="">{placeholder}</option>
    {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
  </select>;
}

export function useOptions(path, label = "title") {
  const { data, message } = useRequest(path);
  const rows = Array.isArray(data) ? data : data?.result;
  return { options: rows?.map((row) => [row.id, row[label]]) || [], title: message };
}

export function FilterBar({ onFilter, search = true, children }) {
  return <form className="toolbar" onSubmit={(event) => {
    event.preventDefault();
    onFilter(Object.fromEntries(new FormData(event.currentTarget)));
  }}>
    {search && <label><span>جست‌وجو</span><input type="search" name="search" maxLength={200} /></label>}
    {children}
    <button className="btn" type="submit">اعمال فیلتر</button>
  </form>;
}

export function Collection({ path, filters = {}, ...props }) {
  const query = new URLSearchParams(Object.entries(filters)
    .map(([key, value]) => [key, value.trim()])
    .filter(([, value]) => value));
  return <PagedResults key={`${path}?${query}`} path={path} query={query} {...props} />;
}

function PagedResults({ path, query, auth = false, revision = 0, renderItem }) {
  const [page, setPage] = useState(1);
  const params = new URLSearchParams(query);
  params.set("pageIndex", String(page));
  params.set("pageSize", String(pageSize));
  const { status, data, message } = useRequest(`${path}?${params}`, { auth, revision });
  if (status === "loading") return <Notice kind="loading">در حال دریافت اطلاعات…</Notice>;
  if (status === "error") return <Notice kind="error">{message}</Notice>;
  if (!Array.isArray(data?.result) || !Number.isFinite(data?.count))
    return <Notice kind="error">پاسخ API با ساختار فهرست مطابقت ندارد.</Notice>;

  return <>
    {data.result.length ? <div className="grid">{data.result.map(renderItem)}</div>
      : <Notice kind="empty">موردی برای نمایش وجود ندارد.</Notice>}
    {(data.count > pageSize || page > 1) && <div className="pager">
      <button className="btn" type="button" onClick={() => setPage(page - 1)} disabled={page <= 1}>قبلی</button>
      <span>صفحهٔ {num.format(page)}</span>
      <button className="btn" type="button" onClick={() => setPage(page + 1)} disabled={page * pageSize >= data.count}>بعدی</button>
    </div>}
  </>;
}
