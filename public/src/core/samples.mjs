const sampleDate = "2026-11-30T09:00:00Z";
const articles = [
  {
    id: 1,
    slug: "prepare",
    languageCode: "fa",
    kind: 4,
    title: "برای جلسهٔ پیش از عمل چه آماده کنیم؟",
    summary:
      "نمونهٔ نمایشی برای مرور ساختار یک مطلب آموزشی و فهرست سؤال‌های قابل طرح با پزشک.",
    publishedAt: sampleDate,
  },
  {
    id: 2,
    slug: "followup",
    languageCode: "fa",
    kind: 5,
    title: "برنامهٔ پیگیری پس از عمل",
    summary:
      "نمونهٔ نمایشی برای آشنایی با بخش آموزش. دستورهای مخصوص خود را از تیم درمان بگیرید.",
    publishedAt: sampleDate,
  },
  {
    id: 3,
    slug: "visit",
    languageCode: "fa",
    kind: 1,
    title: "در اولین جلسهٔ مشاوره چه می‌گذرد؟",
    summary: "یک کارت نمونه برای معرفی جلسهٔ مشاوره.",
    publishedAt: sampleDate,
  },
];
const sampleAppointment = {
  id: 12,
  clinicianId: 1,
  clinicianName: "پزشک نمونه",
  mode: 1,
  startsAt: sampleDate,
  endsAt: "2026-11-30T09:30:00Z",
  status: 2,
};
const sampleProduct = {
  id: 1,
  title: "محصول نمونه",
  productType: "تجهیزات نمونه",
  productBrand: "برند نمونه",
  price: 150000,
  summary: "صرفاً برای پیش‌نمایش کاتالوگ.",
};
export function samples(path) {
  const [route, raw] = path.split("?"),
    q = new URLSearchParams(raw);
  const wrap = (all) => {
    const page = Number(q.get("pageIndex") || 1),
      size = Number(q.get("pageSize") || 12);
    const rows = all.filter(
      (r) =>
        !q.get("search") ||
        `${r.title || ""} ${r.summary || ""}`.includes(q.get("search")),
    );
    return {
      count: rows.length,
      result: rows.slice((page - 1) * size, page * size),
    };
  };
  if (route === "Education/topics")
    return wrap([{ id: 1, title: "مراقبت جراحی" }]);
  if (route === "Education/articles")
    return wrap(
      articles.filter(
        (a) => !q.get("kind") || a.kind === Number(q.get("kind")),
      ),
    );
  if (route.startsWith("Education/articles/")) {
    const article = articles.find((a) => a.slug === route.split("/").at(-1));
    if (!article) throw new Error("مطلب نمونه پیدا نشد.");
    return {
      article,
      blocks: [
        {
          heading: "یادداشت نمونه",
          text: "این صفحه فقط برای نمایش چیدمان مطلب است و توصیهٔ درمانی نیست.",
        },
      ],
      sources: [],
    };
  }
  if (route === "Clinic/appointments")
    return wrap(
      Number(q.get("patientId") || 8) === 8 &&
        Number(q.get("status") || 2) === 2
        ? [{ patientId: 8, appointment: sampleAppointment }]
        : [],
    );
  if (route === "PatientPortal/appointments") return wrap([sampleAppointment]);
  if (route === "PatientPortal/care-instructions")
    return wrap([
      {
        id: 1,
        title: "دستور نمونه برای نمایش رابط",
        instructions: "این متن آزمایشی است و دستور درمانی نیست.",
        stage: 2,
        issuedAt: sampleDate,
      },
    ]);
  if (route === "PatientPortal/prescriptions")
    return wrap([
      {
        id: 1,
        issuedAt: sampleDate,
        items: [
          {
            medicationName: "نام داروی نمونه",
            directions: "این نسخه واقعی نیست.",
          },
        ],
      },
    ]);
  if (route === "ProductType" || route === "ProductBrand")
    return [{ id: 1, title: "نمونه" }];
  if (route === "Products") return wrap([sampleProduct]);
  if (route.startsWith("Products/")) return sampleProduct;
  return wrap([]);
}
