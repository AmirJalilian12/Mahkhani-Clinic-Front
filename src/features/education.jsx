import { useState } from "react";
import { useRequest } from "../core/services.jsx";
import { date, kinds } from "../shared/format.mjs";
import { Collection, FilterBar, Select, useOptions } from "../shared/lists.jsx";
import { Card, Notice, Page, routeSegment, safeUrl } from "../shared/ui.jsx";

const kindOptions = kinds.slice(1).map((label, i) => [i + 1, label]);

export function Education() {
  const [filters, setFilters] = useState({});
  const topics = useOptions("Education/topics?pageSize=50");
  return <Page title="مرکز آموزش" description="مطالب منتشرشده دربارهٔ بیماری‌ها، عمل‌ها و مراقبت‌های پیش و پس از جراحی.">
    <FilterBar onFilter={setFilters}>
      <label><span>دسته</span><Select name="kind" options={kindOptions} placeholder="همهٔ دسته‌ها" /></label>
      <label><span>موضوع</span><Select name="topicId" placeholder="همهٔ موضوع‌ها" {...topics} /></label>
    </FilterBar>
    <Collection path="Education/articles" filters={filters} renderItem={(row) => <Card key={row.id} title={row.title}
      description={row.summary} badge={kinds[row.kind]}>
      <p className="meta">{date(row.publishedAt, false)}</p>
      <a className="btn" href={`#article/${encodeURIComponent(row.languageCode)}/${encodeURIComponent(row.slug)}`}>خواندن مطلب ←</a>
    </Card>} />
  </Page>;
}

function ArticleContent({ path }) {
  const { status, data, message } = useRequest(path);
  if (!path) return <Notice kind="error">نشانی مطلب معتبر نیست.</Notice>;
  if (status === "loading") return <Notice kind="loading">در حال دریافت مطلب…</Notice>;
  if (status === "error") return <Notice kind="error">دریافت مطلب ممکن نشد: {message}</Notice>;
  if (!data?.article || !Array.isArray(data.blocks) || !Array.isArray(data.sources))
    return <Notice kind="error">پاسخ API مطلب معتبر نیست.</Notice>;
  return <>
    <h2>{data.article.title}</h2><p className="muted">{data.article.summary}</p>
    {data.blocks.map((block, index) => <ArticleBlock key={block.id ?? index} block={block} />)}
    {data.sources.length > 0 && <><h3>منابع</h3><ul>{data.sources.map((source, index) => {
      const url = safeUrl(source.url, true);
      return <li key={source.id ?? index}>
        {url ? <a className="more" href={url.href}>{source.title}</a> : <span>{source.title}</span>}
        {source.publisher && <span> — {source.publisher}</span>}
      </li>;
    })}</ul></>}
  </>;
}
function ArticleBlock({ block }) {
  return <>
    {block.heading && <h3>{block.heading}</h3>}
    {block.text && <p className="text">{block.text}</p>}
    {block.caption && <p className="meta">{block.caption}</p>}
    {block.videoTranscript ? <details><summary>متن ویدیو</summary><p className="text">{block.videoTranscript}</p></details>
      : block.mediaId && <p className="meta">{block.altText || "نشانی فایل رسانه در API فعلی ارائه نشده است."}</p>}
  </>;
}

export function Article({ parts }) {
  const [language, slug] = parts.map(routeSegment);
  const path = parts.length === 2 && language && slug ? `Education/articles/${language}/${slug}` : null;
  return <Page title="مطلب آموزشی">
    <a href="#education" className="btn page-back">بازگشت به آموزش</a>
    <div className="panel reading-panel"><ArticleContent path={path} /></div>
  </Page>;
}
