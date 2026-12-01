import { useState } from "react";
import { date, num, stages } from "../shared/format.mjs";
import { FormBlock, f } from "../shared/forms.jsx";
import { Collection } from "../shared/lists.jsx";
import { PrivatePage } from "../shared/private-page.jsx";
import { Appointment, Card, Tabs } from "../shared/ui.jsx";

const choices = { appointments: "نوبت‌ها", prescriptions: "نسخه‌ها", "care-instructions": "دستورهای مراقبت" };

function Prescription({ record }) {
  return <Card title={`نسخهٔ ${num.format(record.id)}`} description={date(record.issuedAt)}>
    {record.items?.map((item, index) => <details key={item.id ?? index}>
      <summary>{[item.medicationName, item.strength].filter(Boolean).join(" — ")}</summary>
      <p>{[item.doseAmount != null ? num.format(item.doseAmount) : null, item.doseUnit, item.route, item.frequency]
        .filter(Boolean).join(" • ")}</p>
      <p className="text">{item.directions}</p>
      {(item.startsOn || item.endsOn) && <p className="meta">{date(item.startsOn, false)} تا {date(item.endsOn, false)}</p>}
    </details>)}
  </Card>;
}

const renderers = {
  appointments: (row) => <Appointment key={row.id} appointment={row} />,
  prescriptions: (row) => <Prescription key={row.id} record={row} />,
  "care-instructions": (row) => <Card key={row.id} title={row.title} description={row.instructions} badge={stages[row.stage]} />,
};

function PatientArea({ tab }) {
  const [revision, setRevision] = useState(0);
  return <>
    <Tabs base="portal" choices={choices} selected={tab} />
    <Collection path={`PatientPortal/${tab}`} auth revision={revision} renderItem={renderers[tab]} />
    <FormBlock title="اتصال حساب با کد دعوت" fields={[f("code", "کد دعوت")]}
      endpoint="PatientPortal/account-invitation/redeem" onSuccess={() => setRevision((value) => value + 1)} />
  </>;
}

export function Portal({ parts }) {
  const tab = Object.hasOwn(choices, parts[0]) ? parts[0] : "appointments";
  return <PrivatePage title="پنل بیمار" description="فقط نوبت‌های خودتان و نسخه‌ها و دستورهای به‌اشتراک‌گذاشته‌شده را می‌بینید.">
    <PatientArea tab={tab} />
  </PrivatePage>;
}
