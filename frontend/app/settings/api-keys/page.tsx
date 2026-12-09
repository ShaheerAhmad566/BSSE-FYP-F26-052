"use client";
import SettingsForm from "../../_components/modules/SettingsForm";

export default function ApiKeySettings() {
  return (
    <SettingsForm title="API Keys" subtitle="Third-party services (yeh keys sirf backend pe use hongi)" fields={[
      { name: "openaiKey", label: "LLM API key (Claude / OpenAI)", type: "password", full: true },
      { name: "elevenlabsKey", label: "Voice (TTS) API key", type: "password", full: true },
      { name: "mapsKey", label: "Maps API key", type: "password", full: true },
      { name: "stripeKey", label: "Stripe secret key", type: "password", full: true },
      { name: "smsKey", label: "SMS gateway key", type: "password", full: true },
    ]} />
  );
}
