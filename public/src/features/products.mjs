import { api } from "../core/api.mjs";
import { routeSignal } from "../core/session.mjs";
import {
  el,
  notice,
  page,
  select,
  filters,
  filterSubmit,
  labeled,
  link,
  card,
  safeUrl,
} from "../shared/ui.mjs";
import { cards, optionsFrom } from "../shared/lists.mjs";
import { num } from "../shared/format.mjs";
function productImageUrl(raw) {
  const sameOrigin = safeUrl(raw);
  if (sameOrigin) return sameOrigin;
  const image = safeUrl(raw, true);
  if (!image) return null;
  const u = new URL(image);
  return ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname) &&
    u.pathname.startsWith("/images/products/")
    ? u.pathname + u.search
    : null;
}
function productCard(r, detail = false) {
  const a = card(
    r.title,
    detail ? r.description || r.summary : r.summary,
    r.productType,
  );
  const url = productImageUrl(r.pictureUrl);
  if (url && r.pictureUrl) {
    const img = el("img", null, "product-img");
    img.src = url;
    img.alt = r.title;
    img.loading = "lazy";
    img.onerror = () => img.remove();
    a.prepend(img);
  }
  if (r.productBrand) a.append(el("p", r.productBrand, "meta"));
  if (r.price != null)
    a.append(el("p", `قیمت ثبت‌شده: ${num.format(r.price)}`));
  if (!detail)
    a.append(link("جزئیات کالا", `#products/${encodeURIComponent(r.id)}`));
  return a;
}
export async function products(parts) {
  const p = page(
    "کاتالوگ محصولات",
    "مشاهده و جست‌وجوی محصولات موجود در کاتالوگ.",
  );
  if (parts[0]) {
    p.append(link("بازگشت به کاتالوگ", "#products"));
    const out = notice("در حال دریافت کالا…", "loading");
    p.append(out);
    try {
      const r = await api(`Products/${encodeURIComponent(parts[0])}`, {
        signal: routeSignal(),
      });
      out.replaceWith(productCard(r, true));
    } catch (e) {
      if (e.name !== "AbortError") out.replaceWith(notice(e.message, "error"));
    }
    return;
  }
  const { form, searchInput } = filters(p);
  const type = select([], "همه"),
    brand = select([], "همه");
  form.append(labeled("نوع کالا", type), labeled("برند", brand));
  optionsFrom(type, "ProductType");
  optionsFrom(brand, "ProductBrand");
  const load = cards(p, "Products", (r) => productCard(r), {
    makeQuery: () =>
      Object.fromEntries(
        Object.entries({
          search: searchInput.value.trim(),
          typeId: type.value,
          brandId: brand.value,
        }).filter(([, v]) => v),
      ),
  });
  filterSubmit(form, load);
}
