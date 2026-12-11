"use client";
import SettingsForm from "../../_components/modules/SettingsForm";

export default function TemplateSettings() {
  return (
    <SettingsForm title="Email & SMS Templates" subtitle="Variables: {owner} {restaurant} {number} {amount} {date} {time}" fields={[
      { name: "welcomeEmail", label: "Welcome email (new restaurant)", type: "textarea", required: true },
      { name: "invoiceEmail", label: "Invoice email", type: "textarea" },
      { name: "smsOrderReady", label: "SMS — order ready", type: "textarea" },
      { name: "smsReservation", label: "SMS — reservation confirm", type: "textarea" },
    ]}>
      {(v) => {
        const fill = (s: string) => String(s).replace("{owner}", "Haji Aslam").replace(/{restaurant}/g, "Shan-e-Punjab").replace("{number}", "DF-1024").replace("{amount}", "9,999").replace("{date}", "12 Dec").replace("{time}", "8:00 PM");
        return (
          <div className="card">
            <div className="card-title mb12">Preview</div>
            <div className="list">
              {["welcomeEmail", "invoiceEmail", "smsOrderReady", "smsReservation"].map((k) => <div key={k} className="inner small"><div className="tiny muted mb8">{k}</div>{fill(v[k])}</div>)}
            </div>
          </div>
        );
      }}
    </SettingsForm>
  );
}
