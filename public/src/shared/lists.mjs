import { api } from "../core/api.mjs";
import { routeSignal } from "../core/session.mjs";
import { num } from "./format.mjs";
import { el, btn, notice } from "./ui.mjs";
export function cards(
  parent,
  path,
  painter,
  { auth = false, makeQuery = () => ({}) } = {},
) {
  const out = el("div"),
    pager = el("div", null, "pager"),
    parentSignal = routeSignal();
  parent.append(out, pager);
  let request = 0;
  async function load(index = 1) {
    const key = ++request;
    out.replaceChildren(notice("در حال دریافت اطلاعات…", "loading"));
    pager.replaceChildren();
    try {
      const q = new URLSearchParams({
        pageIndex: index,
        pageSize: 12,
        ...makeQuery(),
      });
      const data = await api(`${path}?${q}`, { auth, signal: parentSignal });
      if (key !== request || parentSignal.aborted) return;
      const rows = data.result || [];
      const grid = el("div", null, "grid");
      rows.forEach((item) => grid.append(painter(item)));
      out.replaceChildren(
        rows.length ? grid : notice("موردی برای نمایش وجود ندارد.", "empty"),
      );
      const previous = btn("قبلی", () => load(index - 1)),
        next = btn("بعدی", () => load(index + 1));
      previous.disabled = index <= 1;
      next.disabled = index * 12 >= data.count;
      if (data.count > 12 || index > 1)
        pager.append(previous, el("span", `صفحهٔ ${num.format(index)}`), next);
    } catch (e) {
      if (key === request && !parentSignal.aborted)
        out.replaceChildren(notice(e.message, "error"));
    }
  }
  load();
  return load;
}
export async function optionsFrom(input, path, label = "title") {
  try {
    const r = await api(path, { signal: routeSignal() });
    for (const x of Array.isArray(r) ? r : r.result || []) {
      const o = el("option", x[label]);
      o.value = x.id;
      input.append(o);
    }
  } catch (e) {
    if (e.name !== "AbortError" && input.isConnected) {
      input.title = e.message;
    }
  }
}
