import { createServer } from "node:http";
import { expect, test } from "@playwright/test";
import { createFrontServer } from "../../server.mjs";
import { samples } from "../../src/core/samples.mjs";

const token = "test.only.signature";
let base, upstream, front;

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(`http://127.0.0.1:${server.address().port}`));
  });
}

function json(res, status, data) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(data));
}

async function handler(req, res) {
  const path = req.url.slice("/api/".length);
  if (path === "auth/login") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const { mobile, password } = JSON.parse(Buffer.concat(chunks).toString());
    if (req.method !== "POST" || req.headers.authorization || mobile !== "۰۹۱۲۰۰۰۰۰۰۱" || password !== "browser-test-only")
      return json(res, 401, {});
    return json(res, 200, { accessToken: token, tokenType: "Bearer", expiresIn: 900 });
  }
  if (/^(Clinic|PatientPortal)\//.test(path) && req.headers.authorization !== `Bearer ${token}`)
    return json(res, 401, {});
  if (path.startsWith("Clinic/clinicians")) return json(res, 403, {});
  if (path.startsWith("PatientPortal/prescriptions")) return json(res, 401, {}); // Simulate a server-rejected session.
  if (path.startsWith("Clinic/appointments") && req.method === "POST") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const { patientId, clinicianId, mode, startsAt, endsAt } = JSON.parse(Buffer.concat(chunks).toString());
    if (patientId !== 8 || clinicianId !== 1 || mode !== 1 || !startsAt.endsWith("Z") || !endsAt.endsWith("Z"))
      return json(res, 400, {});
    return json(res, 201, { appointment: { id: 13 } });
  }
  try {
    json(res, 200, samples(path));
  } catch {
    json(res, 404, {});
  }
}

test.beforeAll(async () => {
  upstream = createServer((req, res) => handler(req, res).catch(() => json(res, 500, {})));
  const target = await listen(upstream);
  front = createFrontServer(target);
  base = await listen(front);
});

test.afterAll(async () => {
  await Promise.all([front, upstream].filter(Boolean).map((server) => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  })));
});

async function signIn(page, password = "browser-test-only") {
  await page.getByLabel("شماره موبایل", { exact: true }).fill("۰۹۱۲۰۰۰۰۰۰۱");
  await page.getByLabel("رمز عبور", { exact: true }).fill(password);
  await page.getByRole("button", { name: "ورود", exact: true }).click();
}

test("React uses Bearer, preserves the session after 403, and shows login again after 401", async ({ page, context }) => {
  await page.goto(`${base}/#portal`);
  await signIn(page, "incorrect");
  await expect(page.getByRole("alert")).toContainText("رمز عبور درست نیست");
  const authorized = page.waitForRequest((req) => new URL(req.url()).pathname === "/api/PatientPortal/appointments");
  await signIn(page);
  expect((await authorized).headers().authorization).toBe(`Bearer ${token}`);
  await expect(page.getByText("پزشک نمونه")).toBeVisible();
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  expect(await context.cookies()).toEqual([]);

  await page.getByRole("link", { name: "مدیریت مطب", exact: true }).click();
  await page.getByLabel("نام پزشک").fill("نام آزمایشی");
  await page.getByLabel("شناسهٔ حساب پزشک").fill("only-test-account");
  await page.getByRole("button", { name: "ثبت", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("اجازهٔ این عملیات را ندارد");
  await expect(page.getByRole("button", { name: "خروج", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "پنل بیمار", exact: true }).click();
  await page.getByRole("link", { name: "نسخه‌ها", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("نشست معتبر نیست");
  await expect(page.getByLabel("شماره موبایل", { exact: true })).toBeVisible();
});

test("React posts an authenticated scheduling form and discards the session on reload", async ({ page }) => {
  await page.goto(`${base}/#clinic`);
  await signIn(page);
  await expect(page.getByText("پزشک نمونه")).toBeVisible();
  const form = page.locator("details").filter({ has: page.getByText("ثبت نوبت", { exact: true }) });
  await form.locator("summary").click();
  await form.getByLabel("شناسهٔ بیمار", { exact: true }).fill("8");
  await form.getByLabel("شناسهٔ پزشک").fill("1");
  await form.getByLabel("نوع نوبت").selectOption("1");
  await form.getByLabel("شروع (میلادی، ساعت محلی)").fill("2026-12-02T09:00");
  await form.getByLabel("پایان (میلادی، ساعت محلی)").fill("2026-12-02T09:30");
  await form.getByRole("button", { name: "ثبت", exact: true }).click();
  await expect(form.getByRole("status")).toContainText("عملیات انجام شد");
  await page.reload();
  await expect(page.getByLabel("شماره موبایل", { exact: true })).toBeVisible();
  await expect(page.getByText("پزشک نمونه")).toHaveCount(0);
});

test("mobile RTL preview loads all routes, does not contact the API, and disables writes", async ({ page }) => {
  const errors = [];
  const calls = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (req) => {
    if (new URL(req.url()).pathname.startsWith("/api/")) calls.push(req.method());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/?demo=1`);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("آگاهانه آماده شوید");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "منو" }).click();
  await page.getByRole("navigation", { name: "منوی اصلی" }).getByRole("link", { name: "مرکز آموزش" }).click();
  await page.getByRole("link", { name: /خواندن مطلب/ }).first().click();
  await expect(page.getByRole("heading", { name: "یادداشت نمونه" })).toBeVisible();
  await page.goto(`${base}/?demo=1#products`);
  await page.getByRole("link", { name: "جزئیات کالا" }).click();
  await expect(page.getByRole("heading", { name: "محصول نمونه" })).toBeVisible();
  await page.goto(`${base}/?demo=1#portal/prescriptions`);
  await expect(page.getByRole("heading", { name: "نسخهٔ ۱" })).toBeVisible();
  await page.goto(`${base}/?demo=1#clinic/care`);
  await expect(page.getByText("صدور نسخه", { exact: true })).toBeVisible();
  await page.goto(`${base}/?demo=1#admin/medications`);
  await expect(page.getByRole("button", { name: "ثبت در پیش‌نمایش غیرفعال است" })).toBeDisabled();
  expect(calls).toEqual([]);
  expect(errors).toEqual([]);
});
