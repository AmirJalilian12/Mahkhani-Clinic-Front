export const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text !== undefined && text !== null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
export const link = (label, href, cls = "btn") => {
  const n = el("a", label, cls);
  n.href = href;
  return n;
};
export const btn = (label, run) => {
  const n = el("button", label, "btn");
  n.type = "button";
  n.onclick = run;
  return n;
};
export function safeUrl(raw, external = false) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const u = new URL(raw, location.href);
    return ["https:", "http:"].includes(u.protocol) &&
      (external || u.origin === location.origin)
      ? u.href
      : null;
  } catch {
    return null;
  }
}
export function page(title, description) {
  const p = el("section", null, "page");
  const h = el("h1", title);
  h.tabIndex = -1;
  const mast = el("header", null, "page-mast");
  mast.append(h, el("p", description, "muted"));
  p.append(mast);
  document.querySelector("#app").append(p);
  return p;
}
export function notice(text, kind = "") {
  const d = el("div", text, `notice ${kind}`);
  d.setAttribute("role", kind === "error" ? "alert" : "status");
  return d;
}
export function card(title, description, badge) {
  const a = el("article", null, "card");
  if (badge) a.append(el("span", badge, "eyebrow"));
  a.append(el("h3", title));
  if (description) a.append(el("p", description, "text"));
  return a;
}
export function select(options, placeholder) {
  const input = el("select");
  if (placeholder) {
    const o = el("option", placeholder);
    o.value = "";
    input.append(o);
  }
  options.forEach(([v, t]) => {
    const o = el("option", t);
    o.value = v;
    input.append(o);
  });
  return input;
}
export function labeled(label, input) {
  const wrapper = el("label");
  wrapper.append(el("span", label), input);
  return wrapper;
}
export function filters(parent, { search = true } = {}) {
  const form = el("form", null, "toolbar");
  let searchInput;
  if (search) {
    searchInput = el("input");
    searchInput.type = "search";
    searchInput.maxLength = 200;
    form.append(labeled("جست‌وجو", searchInput));
  }
  parent.append(form);
  return { form, searchInput };
}
export function filterSubmit(form, load) {
  const s = el("button", "اعمال فیلتر", "btn");
  form.append(s);
  form.onsubmit = (e) => {
    e.preventDefault();
    load();
  };
}
