import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError, createApi } from "../src/core/api.mjs";
import { samples } from "../src/core/samples.mjs";
import { createSession } from "../src/core/session.mjs";

const jwt = "header.payload.signature"; // Only an inert test value.
const response = { accessToken: jwt, tokenType: "Bearer", expiresIn: 900 };

const body = (data, status = 200) => Response.json(data, { status });

function bind(t, fetchImpl, session = createSession()) {
  t.after(() => session.end());
  return { session, api: createApi({ session, fetchImpl }) };
}

test("login sends the exact JSON contract and uses Bearer only on protected calls", async (t) => {
  const calls = [];
  const { api, session } = bind(t, async (path, options) => {
    calls.push({ path, ...options });
    return body(path.endsWith("/login") ? response : { count: 0, result: [] });
  });
  const password = " synthetic-only ";
  await api.signIn(" ۰۹۱۲۰۰۰۰۰۰۱ ", password);
  assert.equal(session.getSnapshot().authenticated, true);
  assert.equal(createSession().getSnapshot().authenticated, false);
  assert.equal(calls[0].path, "/api/auth/login");
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(calls[0].body), { mobile: "۰۹۱۲۰۰۰۰۰۰۱", password });
  assert.equal(calls[0].headers.Authorization, undefined);
  assert.equal(calls[0].credentials, "omit");
  assert.equal(calls[0].cache, "no-store");
  assert.equal(calls[0].redirect, "error");
  await api.request("Education/topics?pageSize=1");
  assert.equal(calls[1].headers.Authorization, undefined);
  await api.request("PatientPortal/appointments", { auth: true });
  assert.equal(calls[2].headers.Authorization, `Bearer ${jwt}`);
  session.end("logout");
  assert.equal(calls[2].signal.aborted, true);
  await assert.rejects(api.request("PatientPortal/appointments", { auth: true }), { status: 401 });
  assert.equal(calls.length, 3);
});

test("a failed login stays signed out and rejects a malformed token response", async (t) => {
  let payload = new Response(null, { status: 401 });
  const { api, session } = bind(t, async () => payload);
  await assert.rejects(api.signIn("09120000001", "invalid-test-only"), (error) =>
    error instanceof ApiError && error.status === 401 && error.message.includes("موقتاً قفل شده"));
  assert.equal(session.getSnapshot().authenticated, false);
  for (const change of [{ accessToken: "not-a-jwt" }, { tokenType: "Basic" }, { expiresIn: "900" }, { expiresIn: 0 }]) {
    payload = body({ ...response, ...change });
    await assert.rejects(api.signIn("09120000001", "test-only"), /پاسخ ورود معتبر نیست/);
    assert.equal(session.getAccess(), null);
  }
});

test("403 does not end a login, while 401 on a protected request invalidates it", async (t) => {
  let status = 403;
  const { api, session } = bind(t, async () => new Response(null, { status }));
  session.start(response);
  await assert.rejects(api.request("Clinic/clinicians", { auth: true }), { status: 403 });
  assert.equal(session.getSnapshot().authenticated, true);
  status = 401;
  await assert.rejects(api.request("PatientPortal/appointments", { auth: true }), { status: 401 });
  assert.deepEqual(session.getSnapshot(), { authenticated: false, reason: "rejected" });
});

test("expiry aborts protected calls and removes the JWT at the reported end time", async (t) => {
  let now = 0;
  const session = createSession({ now: () => now });
  const { api } = bind(t, async () => { assert.fail("expired access must not reach fetch"); }, session);
  session.start(response);
  const old = session.getAccess();
  now += response.expiresIn * 1000;
  await assert.rejects(api.request("PatientPortal/appointments", { auth: true }), { status: 401 });
  assert.equal(old.controller.signal.aborted, true);
  assert.deepEqual(session.getSnapshot(), { authenticated: false, reason: "expired" });
});

test("a stale unauthorized response cannot invalidate a newer session", async (t) => {
  let finish;
  const { api, session } = bind(t, () => new Promise((resolve) => { finish = resolve; }));
  session.start(response);
  const request = api.request("PatientPortal/appointments", { auth: true });
  session.start({ ...response, accessToken: "new.jwt.value" });
  finish(new Response(null, { status: 401 }));
  await assert.rejects(request, { name: "AbortError" });
  assert.equal(session.getAccess().token, "new.jwt.value");
});

test("preview uses sample data without a connection, and cannot log in or write", async (t) => {
  const session = createSession();
  t.after(() => session.end());
  const api = createApi({ session, preview: samples, fetchImpl: () => assert.fail("preview contacted the API") });
  const result = await api.request("PatientPortal/appointments", { auth: true });
  assert.equal(result.count, 1);
  await assert.rejects(api.signIn("09120000001", "test-only"), /هیچ اطلاعاتی ثبت نمی‌شود/);
  await assert.rejects(api.request("Clinic/patients", { method: "POST", auth: true }), /هیچ اطلاعاتی ثبت نمی‌شود/);
  assert.equal(session.getAccess(), null);
});
