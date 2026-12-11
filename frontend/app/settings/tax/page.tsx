"use client";
import SettingsForm from "../../_components/modules/SettingsForm";

export default function TaxSettings() {
  return (
    <SettingsForm title="Tax & Charges" subtitle="Default tax and service charge for new restaurants" fields={[
      { name: "taxName", label: "Tax name", placeholder: "GST", required: true },
      { name: "defaultTax", label: "Default tax (%)", type: "number", min: 0, max: 100 },
      { name: "defaultServiceCharge", label: "Default service charge (%)", type: "number", min: 0, max: 100 },
      { name: "ntn", label: "NTN / Tax number" },
    ]}>
      {(v) => (
        <div className="card">
          <div className="card-title mb8">Example</div>
          <div className="small">On a Rs 1,000 bill: {v.taxName} Rs {Math.round(1000 * Number(v.defaultTax) / 100)} + service Rs {Math.round(1000 * Number(v.defaultServiceCharge) / 100)} = <b>Rs {Math.round(1000 * (1 + (Number(v.defaultTax) + Number(v.defaultServiceCharge)) / 100))}</b></div>
        </div>
      )}
    </SettingsForm>
  );
}
