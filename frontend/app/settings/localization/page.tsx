"use client";
import SettingsForm from "../../_components/modules/SettingsForm";

export default function LocalizationSettings() {
  return (
    <SettingsForm title="Localization" subtitle="Currency, time zone and language" fields={[
      { name: "currency", label: "Currency", type: "select", options: ["PKR", "USD", "AED", "GBP", "SAR"].map((x) => ({ value: x, label: x })) },
      { name: "currencySymbol", label: "Currency symbol", required: true, maxLength: 4 },
      { name: "timezone", label: "Time zone", type: "select", options: ["Asia/Karachi", "Asia/Dubai", "Europe/London", "UTC"].map((x) => ({ value: x, label: x })) },
      { name: "language", label: "Default language", type: "select", options: ["English", "Urdu", "Roman Urdu"].map((x) => ({ value: x, label: x })) },
      { name: "dateFormat", label: "Date format", type: "select", options: ["DD MMM YYYY", "DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"].map((x) => ({ value: x, label: x })) },
    ]} />
  );
}
