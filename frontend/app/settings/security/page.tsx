"use client";
import SettingsForm from "../../_components/modules/SettingsForm";

export default function SecuritySettings() {
  return (
    <SettingsForm title="Security" subtitle="Passwords, sessions aur login protection" fields={[
      { name: "minPasswordLength", label: "Minimum password length", type: "number" },
      { name: "loginAttempts", label: "Max login attempts", type: "number" },
      { name: "sessionTimeout", label: "Session timeout (minutes)", type: "number" },
      { name: "requireSpecialChar", label: "Password mein special character zaroori", type: "toggle" },
      { name: "twoFactor", label: "Two-factor authentication (admins)", type: "toggle" },
    ]} />
  );
}
