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
import { date, kinds } from "../shared/format.mjs";
export function education() {
  const p = page(
    "مرکز آموزش",
    "مطالب منتشرشده دربارهٔ بیماری‌ها، عمل‌ها و مراقبت‌های پیش و پس از جراحی.",
  );
  const { form, searchInput } = filters(p);
  const kind = select(
    kinds.slice(1).map((s, i) => [i + 1, s]),
    "همهٔ دسته‌ها",
  );
  const topic = select([], "همهٔ موضوع‌ها");
  form.append(labeled("دسته", kind), labeled("موضوع", topic));
  optionsFrom(topic, "Education/topics?pageSize=50");
  const load = cards(
    p,
    "Education/articles",
    (row) => {
      const a = card(row.title, row.summary, kinds[row.kind]);
      a.append(
        el("p", date(row.publishedAt, false), "meta"),
        link(
          "خواندن مطلب ←",
          `#article/${encodeURIComponent(row.languageCode)}/${encodeURIComponent(row.slug)}`,
        ),
      );
      return a;
    },
    {
      makeQuery: () =>
        Object.fromEntries(
          Object.entries({
            search: searchInput.value.trim(),
            kind: kind.value,
            topicId: topic.value,
          }).filter(([, v]) => v),
        ),
    },
  );
  filterSubmit(form, load);
}
export async function article(parts) {
  const p = page("مطلب آموزشی", "");
  p.append(link("بازگشت به آموزش", "#education", "btn page-back"));
  const out = el("div", null, "panel reading-panel");
  p.append(out);
  out.append(notice("در حال دریافت مطلب…", "loading"));
  try {
    const data = await api(
      `Education/articles/${encodeURIComponent(decodeURIComponent(parts[0]))}/${encodeURIComponent(decodeURIComponent(parts[1]))}`,
      { signal: routeSignal() },
    );
    out.replaceChildren(
      el("h2", data.article.title),
      el("p", data.article.summary, "muted"),
    );
    for (const b of data.blocks) {
      if (b.heading) out.append(el("h3", b.heading));
      if (b.text) out.append(el("p", b.text, "text"));
      if (b.caption) out.append(el("p", b.caption, "meta"));
      if (b.videoTranscript) {
        const d = el("details");
        d.append(
          el("summary", "متن ویدیو"),
          el("p", b.videoTranscript, "text"),
        );
        out.append(d);
      } else if (b.mediaId)
        out.append(
          el(
            "p",
            b.altText || "نشانی فایل رسانه در API فعلی ارائه نشده است.",
            "meta",
          ),
        );
    }
    if (data.sources.length) {
      out.append(el("h3", "منابع"));
      const ul = el("ul");
      for (const source of data.sources) {
        const li = el("li");
        const url = safeUrl(source.url, true);
        li.append(
          url ? link(source.title, url, "more") : el("span", source.title),
        );
        if (source.publisher) li.append(el("span", ` — ${source.publisher}`));
        ul.append(li);
      }
      out.append(ul);
    }
  } catch (e) {
    if (e.name !== "AbortError")
      out.replaceChildren(
        notice("دریافت مطلب ممکن نشد: " + e.message, "error"),
      );
  }
}
