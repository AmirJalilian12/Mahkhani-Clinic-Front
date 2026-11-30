import { el, card, link } from "../shared/ui.mjs";
import { date, num, stages } from "../shared/format.mjs";
import { cards } from "../shared/lists.mjs";
import { formBlock, f } from "../shared/forms.mjs";
import { appt } from "../shared/appointment.mjs";
import { protectedPage } from "../shared/private-page.mjs";
function prescription(p) {
  const a = card(`نسخهٔ ${num.format(p.id)}`, date(p.issuedAt));
  for (const i of p.items || []) {
    const d = el("details");
    d.append(
      el("summary", [i.medicationName, i.strength].filter(Boolean).join(" — ")),
      el(
        "p",
        [
          i.doseAmount != null ? num.format(i.doseAmount) : null,
          i.doseUnit,
          i.route,
          i.frequency,
        ]
          .filter(Boolean)
          .join(" • "),
      ),
      el("p", i.directions, "text"),
    );
    if (i.startsOn || i.endsOn)
      d.append(
        el(
          "p",
          `${date(i.startsOn, false)} تا ${date(i.endsOn, false)}`,
          "meta",
        ),
      );
    a.append(d);
  }
  return a;
}
export function portal(parts, refresh) {
  const p = protectedPage(
    "پنل بیمار",
    "فقط نوبت‌های خودتان و نسخه‌ها و دستورهای به‌اشتراک‌گذاشته‌شده را می‌بینید.",
    refresh,
  );
  if (!p) return;
  const pages = {
    appointments: ["نوبت‌ها", appt],
    prescriptions: ["نسخه‌ها", prescription],
    "care-instructions": [
      "دستورهای مراقبت",
      (r) => card(r.title, r.instructions, stages[r.stage]),
    ],
  };
  const tab = Object.hasOwn(pages, parts[0]) ? parts[0] : "appointments";
  const nav = el("div", null, "toolbar");
  for (const [k, [label]] of Object.entries(pages)) {
    const a = link(label, `#portal/${k}`, `btn${k === tab ? " primary" : ""}`);
    if (k === tab) a.setAttribute("aria-current", "page");
    nav.append(a);
  }
  p.append(nav);
  const load = cards(p, `PatientPortal/${tab}`, (r) => pages[tab][1](r), {
    auth: true,
  });
  formBlock(
    p,
    "اتصال حساب با کد دعوت",
    [f("code", "کد دعوت")],
    () => "PatientPortal/account-invitation/redeem",
    { onSuccess: load },
  );
}
