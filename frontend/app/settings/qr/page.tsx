"use client";
/* eslint-disable @next/next/no-img-element */ // images data-URL / external QR hain, next/image ki zaroorat nahi
import SettingsForm from "../../_components/modules/SettingsForm";
import { qrUrl } from "../../_lib/utils";

export default function QrSettings() {
  return (
    <SettingsForm title="QR Settings" subtitle="Table QR codes ka design aur link format" fields={[
      { name: "qrDomain", label: "QR link domain", help: "Link: https://{domain}/{restaurant}/t/{table}" },
      { name: "qrLabel", label: "QR ke neeche text" },
      { name: "qrStyle", label: "Style", type: "select", options: [{ value: "classic", label: "Classic" }, { value: "rounded", label: "Rounded" }, { value: "dots", label: "Dots" }] },
      { name: "qrColor", label: "QR color", type: "color" },
      { name: "qrShowLogo", label: "Restaurant logo dikhayein", type: "toggle" },
    ]}>
      {(v) => (
        <div className="card">
          <div className="card-title mb12">Preview</div>
          <div className="qr-card" style={{ maxWidth: 220 }}>
            <div className="semi small">Shan-e-Punjab</div>
            <img src={qrUrl(`https://${v.qrDomain}/shan-e-punjab/t/T-01`, 220, String(v.qrColor))} alt="QR" style={{ borderRadius: v.qrStyle === "rounded" ? 12 : 0 }} />
            <div className="h3">T-01</div>
            <div className="tiny text-primary semi">{v.qrLabel}</div>
            <div className="tiny muted mt4">https://{v.qrDomain}/shan-e-punjab/t/T-01</div>
          </div>
        </div>
      )}
    </SettingsForm>
  );
}
