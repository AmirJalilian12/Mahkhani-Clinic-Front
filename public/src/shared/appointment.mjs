import { card, el } from "./ui.mjs";
import { date, num, modes, statuses } from "./format.mjs";
export function appt(a, patientId) {
  const n = card(
    a.clinicianName,
    `${date(a.startsAt)} تا ${date(a.endsAt)}`,
    statuses[a.status],
  );
  n.append(
    el(
      "p",
      `نوبت ${num.format(a.id)} • ${modes[a.mode] || "—"}${patientId != null ? " • بیمار " + num.format(patientId) : ""}`,
      "meta",
    ),
  );
  return n;
}
