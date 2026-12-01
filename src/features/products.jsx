import { useState } from "react";
import { useRequest } from "../core/services.jsx";
import { num } from "../shared/format.mjs";
import { Collection, FilterBar, Select, useOptions } from "../shared/lists.jsx";
import { Card, Notice, Page, routeSegment, safeUrl } from "../shared/ui.jsx";

function productImage(raw) {
  const image = safeUrl(raw, true);
  return image && image.pathname.startsWith("/images/products/") &&
    (image.origin === location.origin || ["localhost", "127.0.0.1", "[::1]"].includes(image.hostname))
    ? image.pathname + image.search : null;
}

function ProductCard({ row, detail = false }) {
  const [failed, setFailed] = useState(false);
  const src = productImage(row.pictureUrl);
  return <Card title={row.title} badge={row.productType} description={detail ? row.description || row.summary : row.summary}
    image={src && !failed ? <img src={src} className="product-img" alt={row.title} loading="lazy" onError={() => setFailed(true)} /> : null}>
    {row.productBrand && <p className="meta">{row.productBrand}</p>}
    {row.price != null && <p>قیمت ثبت‌شده: {num.format(row.price)}</p>}
    {!detail && <a className="btn" href={`#products/${encodeURIComponent(row.id)}`}>جزئیات کالا</a>}
  </Card>;
}

function ProductDetail({ id }) {
  const { status, data, message } = useRequest(id ? `Products/${id}` : null);
  return <>
    <a className="btn" href="#products">بازگشت به کاتالوگ</a>
    {!id ? <Notice kind="error">نشانی کالا معتبر نیست.</Notice>
      : status === "loading" ? <Notice kind="loading">در حال دریافت کالا…</Notice>
      : status === "error" ? <Notice kind="error">{message}</Notice>
      : data ? <ProductCard row={data} detail /> : <Notice kind="error">پاسخ API کالا معتبر نیست.</Notice>}
  </>;
}

function Catalog() {
  const [filters, setFilters] = useState({});
  const types = useOptions("ProductType");
  const brands = useOptions("ProductBrand");
  return <>
    <FilterBar onFilter={setFilters}>
      <label><span>نوع کالا</span><Select name="typeId" placeholder="همه" {...types} /></label>
      <label><span>برند</span><Select name="brandId" placeholder="همه" {...brands} /></label>
    </FilterBar>
    <Collection path="Products" filters={filters} renderItem={(row) => <ProductCard key={row.id} row={row} />} />
  </>;
}

export function Products({ parts }) {
  return <Page title="کاتالوگ محصولات" description="مشاهده و جست‌وجوی محصولات موجود در کاتالوگ.">
    {parts[0] ? <ProductDetail id={routeSegment(parts[0])} /> : <Catalog />}
  </Page>;
}
