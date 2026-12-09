"use client";
import { useRef } from "react";
import { useStore } from "../../_lib/store";
import { Button, Icon, StatCard, useConfirm, useToast } from "../../_components/ui";
import SettingsForm from "../../_components/modules/SettingsForm";
import { downloadText, fmtDateTime } from "../../_lib/utils";
import type { DB } from "../../_lib/types";

export default function BackupSettings() {
  const { db, setSection, importData, resetData } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const ref = useRef<HTMLInputElement>(null);
  const size = (JSON.stringify(db).length / 1024).toFixed(1);
  const backup = () => {
    downloadText(`dineflow-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(db, null, 2), "application/json");
    setSection("settings", { lastBackup: new Date().toISOString() }, { action: "Backup download", target: "Platform", module: "Settings" });
    toast("Backup download ho gaya");
  };
  return (
    <>
      <div className="grid g4">
        <StatCard label="Data size" value={`${size} KB`} icon="database" />
        <StatCard label="Restaurants" value={db.restaurants.length} icon="store" />
        <StatCard label="Orders" value={db.orders.length} icon="orders" />
        <StatCard label="Last backup" value={<span style={{ fontSize: 16 }}>{fmtDateTime(db.settings.lastBackup)}</span>} icon="clock" />
      </div>
      <SettingsForm title="Automatic Backup" fields={[
        { name: "autoBackup", label: "Auto backup", type: "toggle" },
        { name: "backupFrequency", label: "Frequency", type: "select", options: [{ value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }] },
      ]} />
      <div className="card">
        <div className="card-head"><div className="card-title">Manual Backup & Restore</div></div>
        <div className="grid g3">
          <div className="inner"><Icon name="download" /><div className="semi mt8">Backup download</div><div className="tiny muted mb12">Saara data JSON file mein</div><Button size="sm" onClick={backup}>Download</Button></div>
          <div className="inner"><Icon name="upload" /><div className="semi mt8">Restore</div><div className="tiny muted mb12">Backup file se data wapas</div>
            <Button size="sm" variant="outline" onClick={() => ref.current?.click()}>Upload file</Button>
            <input ref={ref} type="file" accept="application/json" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                const data = JSON.parse(await f.text()) as DB;
                if (!Array.isArray(data.restaurants)) throw new Error("bad");
                if (await confirm({ title: "Data restore karein?", message: "Database ka mojooda data replace ho jayega.", confirmText: "Restore" })) { await importData(data); toast("Data restore ho gaya"); }
              } catch (err) { toast(err instanceof SyntaxError || (err as Error).message === "bad" ? "Ghalat backup file" : (err as Error).message, "error"); }
            }} />
          </div>
          <div className="inner"><Icon name="refresh" /><div className="semi mt8">Demo data reset</div><div className="tiny muted mb12">Shuru wala sample data</div>
            <Button size="sm" variant="danger" onClick={async () => { if (await confirm({ title: "Reset karein?", message: "Database ka saara data demo data se replace ho jayega.", confirmText: "Reset" })) { try { await resetData(); toast("Reset ho gaya"); } catch (e) { toast((e as Error).message, "error"); } } }}>Reset</Button>
          </div>
        </div>
      </div>
    </>
  );
}
