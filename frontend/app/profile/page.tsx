"use client";
import { useState } from "react";
import { useStore } from "../_lib/store";
import { useDraft } from "../_lib/hooks";
import { first, useValidation, v } from "../_lib/validate";
import { Avatar, Button, Field, ImageUpload, Input, PageHeader, SaveBar, Textarea, ToggleRow, useToast } from "../_components/ui";
import { timeAgo } from "../_lib/utils";
import { api } from "../_lib/api";

export default function ProfilePage() {
  const { db, setSection } = useStore();
  const toast = useToast();
  const { draft: d, set, dirty, reset, commit } = useDraft(db.profile);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const vp = useValidation(d, (x) => ({ name: first(v.required(x.name, "Name"), v.minLen(x.name, 2, "Name")), email: first(v.required(x.email, "Email"), v.email(x.email)), phone: v.phone(x.phone) }));
  const vpw = useValidation(pw, (x) => ({
    current: v.required(x.current, "Current password"),
    next: first(v.required(x.next, "New password"), x.next && x.next.length < db.settings.minPasswordLength ? `Password must be at least ${db.settings.minPasswordLength} characters` : "",
      db.settings.requireSpecialChar && x.next && !/[^A-Za-z0-9]/.test(x.next) ? "Password must contain a special character" : ""),
    confirm: first(v.required(x.confirm, "Confirm password"), x.confirm && x.confirm !== x.next ? "Passwords do not match" : ""),
  }));
  const mine = db.logs.filter((l) => l.user === db.profile.name).slice(0, 6);
  const save = () => { if (!vp.validate()) return toast("Please fix the highlighted fields", "error"); setSection("profile", d, { action: "Profile update", target: d.name, module: "Profile" }); commit(); toast("Profile save"); };
  const changePw = async () => {
    if (!vpw.validate()) return toast("Please fix the highlighted fields", "error");
    const me = db.team.find((m) => m.email.toLowerCase() === d.email.toLowerCase());
    if (!me) return toast("Your email was not found in the DineFlow Team", "error");
    try {
      await api("/auth/change-password", { method: "POST", body: { teamMemberId: me.id, currentPassword: pw.current, newPassword: pw.next } });
      setPw({ current: "", next: "", confirm: "" }); vpw.reset();
      toast("Password changed");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };
  return (
    <>
      <PageHeader title="My Profile" subtitle="Your details and account settings" />
      <div className="grid" style={{ gridTemplateColumns: "300px minmax(0,1fr)" }}>
        <div className="flex col gap16">
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ display: "flex", justifyContent: "center" }}><Avatar name={d.name} src={d.avatar} size="xl" /></div>
            <div className="h3 mt12">{d.name}</div>
            <div className="small muted">{d.role}</div>
            <div className="small mt8">{d.email}</div>
          </div>
          <div className="card">
            <div className="card-title mb12">My recent activity</div>
            <div className="list">{mine.map((l) => <div key={l.id} className="small"><b>{l.action}</b> — {l.target}<div className="tiny muted">{timeAgo(l.createdAt)}</div></div>)}{!mine.length && <span className="muted small">Nothing yet</span>}</div>
          </div>
        </div>
        <div className="flex col gap16">
          <div className="card">
            <div className="card-head"><div className="card-title">Personal Info</div></div>
            <div className="form-grid">
              <Field label="Photo" full><ImageUpload kind="photo" value={d.avatar} onChange={(v) => set("avatar", v)} label="Upload photo" /></Field>
              <Field label="Name" required error={vp.errors.name}><Input value={d.name} onChange={(v) => set("name", v)} /></Field>
              <Field label="Role"><Input value={d.role} onChange={(v) => set("role", v)} /></Field>
              <Field label="Email" required error={vp.errors.email}><Input type="email" value={d.email} onChange={(v) => set("email", v)} /></Field>
              <Field label="Phone" error={vp.errors.phone}><Input value={d.phone} onChange={(v) => set("phone", v)} /></Field>
              <Field label="Bio" full><Textarea value={d.bio} onChange={(v) => set("bio", v)} /></Field>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><div className="card-title">Notification Preferences</div></div>
            <div className="grid g3" style={{ gap: 8 }}>
              <ToggleRow title="Email" desc="Important updates by email" checked={d.notifyEmail} onChange={(v) => set("notifyEmail", v)} />
              <ToggleRow title="Push" desc="Browser notifications" checked={d.notifyPush} onChange={(v) => set("notifyPush", v)} />
              <ToggleRow title="Tickets" desc="New support tickets" checked={d.notifyTickets} onChange={(v) => set("notifyTickets", v)} />
            </div>
          </div>
          <div className="card">
            <div className="card-head"><div className="card-title">Password Change</div></div>
            <div className="form-grid">
              <Field label="Current password" full required error={vpw.errors.current}><Input type="password" value={pw.current} onChange={(v) => setPw({ ...pw, current: v })} /></Field>
              <Field label="New password" required error={vpw.errors.next}><Input type="password" value={pw.next} onChange={(v) => setPw({ ...pw, next: v })} /></Field>
              <Field label="Confirm password" required error={vpw.errors.confirm}><Input type="password" value={pw.confirm} onChange={(v) => setPw({ ...pw, confirm: v })} /></Field>
            </div>
            <Button className="mt12" icon="lock" onClick={() => void changePw()}>Password update</Button>
          </div>
        </div>
      </div>
      <SaveBar dirty={dirty} onSave={save} onReset={reset} />
    </>
  );
}
