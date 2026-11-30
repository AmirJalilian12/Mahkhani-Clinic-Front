export const demo = new URLSearchParams(location.search).get("demo") === "1";
let token = "";
let expiration;
let route = new AbortController();
export const getToken = () => token;
export const setToken = (value, expiresIn) => {
  clearTimeout(expiration);
  token = value;
  if (value)
    expiration = setTimeout(() => {
      setToken("");
      window.dispatchEvent(new Event("session-expired"));
    }, expiresIn * 1000);
};
export const routeSignal = () => route.signal;
export function resetRoute() {
  route.abort();
  route = new AbortController();
}
