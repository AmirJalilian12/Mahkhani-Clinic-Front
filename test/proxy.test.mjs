import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { createFrontServer } from "../server.mjs";

async function listen(t, server) {
  await new Promise((done, fail) => {
    server.once("error", fail);
    server.listen(0, "127.0.0.1", done);
  });
  t.after(() => new Promise((done) => server.close(done)));
  return `http://127.0.0.1:${server.address().port}`;
}

test("frontend serves its own assets and forwards API reads and authenticated writes", async (t) => {
  const upstream = await listen(
    t,
    createServer(async (req, res) => {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      res.setHeader("content-type", "application/json");
      res.setHeader("set-cookie", "not-forwarded=1");
      res.statusCode = req.method === "POST" ? 201 : 200;
      res.end(
        JSON.stringify({
          url: req.url,
          auth: req.headers.authorization,
          cookie: req.headers.cookie,
          body: Buffer.concat(chunks).toString(),
        }),
      );
    }),
  );
  const base = await listen(t, createFrontServer(upstream));
  const page = await fetch(base);
  assert.equal(page.status, 200);
  const markup = await page.text();
  assert.match(markup, /lang="fa" dir="rtl"/);
  assert.match(markup, /href="\/atelier\.css"/);
  const reactBundle = markup.match(/src="(\/assets\/[^"/]+\.js)"/)?.[1];
  assert.ok(reactBundle, "index references the built React bundle");
  const bundle = await fetch(base + reactBundle);
  assert.equal(bundle.status, 200);
  assert.match(bundle.headers.get("content-type"), /^text\/javascript/);
  assert.match(await bundle.text(), /auth\/login/);
  assert.match(page.headers.get("content-security-policy"), /script-src 'self'/);
  const theme = await fetch(`${base}/atelier.css`);
  assert.equal(theme.status, 200);
  assert.match(theme.headers.get("content-type"), /^text\/css/);
  assert.match(await theme.text(), /\.editorial-hero/);
  const illustration = await fetch(`${base}/assets/continuum.svg`);
  assert.equal(illustration.status, 200);
  assert.match(illustration.headers.get("content-type"), /^image\/svg\+xml/);
  assert.match(await illustration.text(), /^<svg\b/);
  assert.equal((await fetch(`${base}/src/features/admin.mjs`)).status, 404);
  assert.equal((await fetch(`${base}/src/main.jsx`)).status, 404);
  const read = await fetch(`${base}/api/Education/topics?pageSize=1`);
  assert.equal(read.status, 200);
  assert.equal((await read.json()).url, "/api/Education/topics?pageSize=1");
  const body = JSON.stringify({ givenName: "آزمایشی", familyName: "نمونه" });
  const write = await fetch(`${base}/api/Clinic/patients`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Bearer test-only",
      cookie: "not-forwarded=1",
    },
    body,
  });
  assert.equal(write.status, 201);
  assert.equal(write.headers.get("cache-control"), "no-store");
  assert.deepEqual(await write.json(), {
    url: "/api/Clinic/patients",
    auth: "Bearer test-only",
    body,
  });
  const loginBody = JSON.stringify({
    mobile: "09120000001",
    password: "synthetic-test-only",
  });
  const login = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: loginBody,
  });
  assert.equal(login.headers.get("cache-control"), "no-store");
  assert.equal(login.headers.get("set-cookie"), null);
  assert.deepEqual(await login.json(), {
    url: "/api/auth/login",
    body: loginBody,
  });
  const foreignOrigin = await fetch(`${base}/api/Clinic/patients`, {
    method: "POST",
    headers: { origin: "https://example.com" },
  });
  assert.equal(foreignOrigin.status, 403);
  assert.equal((await fetch(`${base}/server.mjs`)).status, 404);
});

test("proxy preserves 401, rejects API redirects, and returns 502 when the backend is down", async (t) => {
  const upstreamServer = createServer((req, res) => {
    if (req.url === "/api/redirect") {
      res.writeHead(302, { location: "/other" });
    } else {
      res.writeHead(401, { "www-authenticate": "Bearer" });
    }
    res.end();
  });
  const upstream = await listen(t, upstreamServer);
  const base = await listen(t, createFrontServer(upstream));
  const challenge = await fetch(`${base}/api/PatientPortal/appointments`);
  assert.equal(challenge.status, 401);
  assert.equal(challenge.headers.get("www-authenticate"), "Bearer");
  await challenge.text();
  const redirect = await fetch(`${base}/api/redirect`);
  assert.equal(redirect.status, 502);
  await redirect.text();
  await new Promise((done, fail) =>
    upstreamServer.close((err) => (err ? fail(err) : done())),
  );
  const down = await fetch(`${base}/api/Education/topics`);
  assert.equal(down.status, 502);
  assert.match((await down.json()).message, /unavailable/);
});
