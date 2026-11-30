import { api } from "../core/api.mjs";
import { demo, routeSignal } from "../core/session.mjs";
import { el, notice, btn } from "../shared/ui.mjs";
import { installIcons } from "../shared/icons.mjs";
function connectionPanel() {
  const panel = el("details", null, "connection-panel");
  const status = notice("در حال بررسی اتصال به API…", "loading");
  const signal = routeSignal();
  const retry = btn("بررسی دوباره", check);
  panel.append(
    el("summary", "وضعیت اتصال به سامانه"),
    status,
    el("div", null, "actions"),
  );
  panel.lastElementChild.append(retry);
  document.querySelector("#app").append(panel);
  async function check() {
    retry.disabled = true;
    status.className = "notice loading";
    status.textContent = "در حال بررسی اتصال به API…";
    try {
      const data = await api("Education/topics?pageIndex=1&pageSize=1", {
        signal,
      });
      if (!Array.isArray(data?.result))
        throw new Error("پاسخ API آموزش با ساختار مورد انتظار مطابقت ندارد.");
      status.className = "notice success";
      status.textContent =
        "متصل به API؛ فهرست موضوع‌های آموزش از بک‌اند دریافت شد.";
    } catch (e) {
      if (signal.aborted) return;
      status.className = "notice error";
      status.textContent = e.message;
    } finally {
      retry.disabled = false;
    }
  }
  check();
}
export function home() {
  const root = document.querySelector("#app");
  root.append(document.querySelector("#home").content.cloneNode(true));
  installIcons(root);
  if (!demo) connectionPanel();
}
