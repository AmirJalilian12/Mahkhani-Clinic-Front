const invalidResponse = "پاسخ ورود معتبر نیست.";
const signedJwt = /^[\w-]+\.[\w-]+\.[\w-]+$/;

export function createSession({ now = Date.now } = {}) {
  const listeners = new Set();
  let state = { authenticated: false, reason: null };
  let access = null;
  let timer;

  function publish(authenticated, reason) {
    if (state.authenticated === authenticated && state.reason === reason) return;
    state = { authenticated, reason };
    for (const listener of listeners) listener();
  }

  function end(reason = null, expectedAccess = access) {
    if (access !== expectedAccess) return;
    clearTimeout(timer);
    const previous = access;
    access = null;
    previous?.controller.abort();
    publish(false, reason);
  }

  function checkExpiry() {
    if (access && now() >= access.expiresAt) end("expired");
  }

  function schedule() {
    checkExpiry();
    if (access) timer = setTimeout(schedule, Math.min(access.expiresAt - now(), 2_147_483_647));
  }

  function start(payload) {
    const { accessToken, tokenType, expiresIn } = payload ?? {};
    if (
      tokenType !== "Bearer" ||
      typeof accessToken !== "string" ||
      !signedJwt.test(accessToken) ||
      !Number.isInteger(expiresIn) ||
      expiresIn <= 0 || expiresIn > 2_147_483_647
    ) throw new Error(invalidResponse);

    clearTimeout(timer);
    access?.controller.abort();
    access = {
      token: accessToken,
      expiresAt: now() + 1000 * expiresIn,
      controller: new AbortController(),
    };
    publish(true, null);
    schedule();
  }

  return {
    start, end, checkExpiry,
    getAccess() {
      checkExpiry();
      return access;
    },
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
