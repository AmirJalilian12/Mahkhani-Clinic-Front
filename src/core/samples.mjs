const sampleDate = "2026-11-30T09:00:00Z";
const articles = [
  { id: 1, slug: "prepare", languageCode: "fa", kind: 4, title: "برای جلسهٔ پیش از عمل چه آماده کنیم؟",
    summary: "نمونهٔ نمایشی برای مرور ساختار یک مطلب آموزشی و فهرست سؤال‌های قابل طرح با پزشک.", publishedAt: sampleDate },
  { id: 2, slug: "followup", languageCode: "fa", kind: 5, title: "برنامهٔ پیگیری پس از عمل",
    summary: "نمونهٔ نمایشی برای آشنایی با بخش آموزش. دستورهای مخصوص خود را از تیم درمان بگیرید.", publishedAt: sampleDate },
  { id: 3, slug: "visit", languageCode: "fa", kind: 1, title: "در اولین جلسهٔ مشاوره چه می‌گذرد؟",
    summary: "یک کارت نمونه برای معرفی جلسهٔ مشاوره.", publishedAt: sampleDate },
];
const appointment = {
  id: 12, clinicianId: 1, clinicianName: "پزشک نمونه", mode: 1,
  startsAt: sampleDate, endsAt: "2026-11-30T09:30:00Z", status: 2,
};
const product = {
  id: 1, title: "محصول نمونه", productType: "تجهیزات نمونه", productBrand: "برند نمونه",
  price: 150000, summary: "صرفاً برای پیش‌نمایش کاتالوگ.",
};

export function samples(path) {
  const [route, raw] = path.split("?");
  const q = new URLSearchParams(raw);
  const matches = (key, value) => !q.get(key) || q.get(key) === String(value);
  const wrap = (all) => {
    const page = Number(q.get("pageIndex") || 1);
    const size = Number(q.get("pageSize") || 12);
    const rows = all.filter((r) => `${r.title || ""} ${r.summary || ""}`.includes(q.get("search") || ""));
    return { count: rows.length, result: rows.slice((page - 1) * size, page * size) };
  };
  switch (route) {
    case "Education/topics": return wrap([{ id: 1, title: "مراقبت جراحی" }]);
    case "Education/articles": return wrap(articles.filter((a) => matches("kind", a.kind) && matches("topicId", 1)));
    case "Clinic/appointments": return wrap(matches("patientId", 8) && matches("status", appointment.status)
      ? [{ patientId: 8, appointment }] : []);
    case "PatientPortal/appointments": return wrap([appointment]);
    case "PatientPortal/care-instructions": return wrap([{
      id: 1, title: "دستور نمونه برای نمایش رابط", instructions: "این متن آزمایشی است و دستور درمانی نیست.",
      stage: 2, issuedAt: sampleDate,
    }]);
    case "PatientPortal/prescriptions": return wrap([{
      id: 1, issuedAt: sampleDate, items: [{ medicationName: "نام داروی نمونه", directions: "این نسخه واقعی نیست." }],
    }]);
    case "ProductType": return [{ id: 1, title: product.productType }];
    case "ProductBrand": return [{ id: 1, title: product.productBrand }];
    case "Products": return wrap(matches("typeId", 1) && matches("brandId", 1) ? [product] : []);
    case "Products/1": return product;
    default:
      if (route.startsWith("Education/articles/")) {
        const article = articles.find((a) => route === `Education/articles/${a.languageCode}/${a.slug}`);
        if (article) return {
          article,
          blocks: [{ heading: "یادداشت نمونه", text: "این صفحه فقط برای نمایش چیدمان مطلب است و توصیهٔ درمانی نیست." }],
          sources: [],
        };
      }
      throw new Error("مورد نمونه پیدا نشد.");
  }
}
