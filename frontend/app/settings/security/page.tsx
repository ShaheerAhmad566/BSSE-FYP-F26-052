"use client";
import SettingsForm from "../../_components/modules/SettingsForm";

export default function SecuritySettings() {
  return (
    <SettingsForm title="Security" subtitle="Passwords, sessions and login protection" fields={[
      { name: "minPasswordLength", label: "Minimum password length", type: "number", min: 6, max: 32 },
      { name: "loginAttempts", label: "Max login attempts", type: "number", min: 1, max: 20 },
      { name: "sessionTimeout", label: "Session timeout (minutes)", type: "number", min: 5, max: 1440 },
      { name: "requireSpecialChar", label: "Require a special character in passwords", type: "toggle" },
      { name: "twoFactor", label: "Two-factor authentication (admins)", type: "toggle" },
    ]} />
  );
}
