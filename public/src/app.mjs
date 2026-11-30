import { demo, resetRoute } from "./core/session.mjs";
import { installIcons } from "./shared/icons.mjs";
import { home } from "./features/home.mjs";
import { education, article } from "./features/education.mjs";
import { portal } from "./features/portal.mjs";
import { clinic } from "./features/clinic.mjs";
import { products } from "./features/products.mjs";
import { admin } from "./features/admin.mjs";

const root = document.querySelector("#app");
const routes = { home, education, article, portal, clinic, products, admin };
document.querySelector("#demo").hidden = !demo;

const nav = document.querySelector("#site-nav");
const navToggle = document.querySelector(".nav-toggle");
const compact = window.matchMedia("(max-width: 850px)");
function showNav(open) {
  navToggle.hidden = !compact.matches;
  nav.hidden = compact.matches && !open;
  navToggle.setAttribute("aria-expanded", String(compact.matches && open));
}
compact.addEventListener("change", () => showNav(false));
navToggle.addEventListener("click", () => showNav(nav.hidden));
nav.addEventListener("click", (e) => {
  if (compact.matches && e.target.closest("a")) {
    showNav(false);
    navToggle.focus();
  }
});
document.querySelector(".masthead").addEventListener("keydown", (e) => {
  if (e.key === "Escape" && compact.matches && !nav.hidden) {
    showNav(false);
    navToggle.focus();
  }
});
showNav(false);

function render() {
  resetRoute();
  root.replaceChildren();
  let [route, ...parts] = location.hash.slice(1).split("/");
  if (route === "clinic" && parts[0] === "admin") {
    route = "admin";
    parts = [];
    history.replaceState(null, "", "#admin");
  }
  if (!Object.hasOwn(routes, route)) route = "home";
  const selected = route === "article" ? "education" : route;
  for (const tab of nav.querySelectorAll("a")) {
    if (tab.hash === `#${selected}`) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  routes[route](parts, render);
}

window.addEventListener("session-expired", render);
window.addEventListener("hashchange", () => {
  if (location.hash === "#main") return;
  showNav(false);
  render();
  window.scrollTo(0, 0);
  root.querySelector("h1")?.focus({ preventScroll: true });
});
installIcons(document);
render();
