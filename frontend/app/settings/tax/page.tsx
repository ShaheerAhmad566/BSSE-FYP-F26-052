"use client";
import SettingsForm from "../../_components/modules/SettingsForm";

export default function TaxSettings() {
  return (
    <SettingsForm title="Tax & Charges" subtitle="Naye restaurants ke liye default tax aur service charge" fields={[
      { name: "taxName", label: "Tax naam", placeholder: "GST" },
      { name: "defaultTax", label: "Default tax (%)", type: "number" },
      { name: "defaultServiceCharge", label: "Default service charge (%)", type: "number" },
      { name: "ntn", label: "NTN / Tax number" },
    ]}>
      {(v) => (
        <div className="card">
          <div className="card-title mb8">Example</div>
          <div className="small">Rs 1,000 ke bill pe: {v.taxName} Rs {Math.round(1000 * Number(v.defaultTax) / 100)} + service Rs {Math.round(1000 * Number(v.defaultServiceCharge) / 100)} = <b>Rs {Math.round(1000 * (1 + (Number(v.defaultTax) + Number(v.defaultServiceCharge)) / 100))}</b></div>
        </div>
      )}
    </SettingsForm>
  );
}
