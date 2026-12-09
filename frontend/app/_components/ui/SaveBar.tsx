import Button from "./Button";

// Unsaved changes ke liye neeche chipki hui bar
export default function SaveBar({ dirty, onSave, onReset }: { dirty: boolean; onSave: () => void; onReset: () => void }) {
  return (
    <div className="card flex center between gap12 no-print" style={{ position: "sticky", bottom: 16, zIndex: 20, padding: "12px 18px", background: dirty ? "#fff" : undefined }}>
      <span className="small muted">{dirty ? "Aap ne changes kiye hain — save karna na bhoolen" : "Sab changes saved hain"}</span>
      <div className="flex gap8">
        <Button variant="ghost" disabled={!dirty} onClick={onReset}>Reset</Button>
        <Button icon="check" disabled={!dirty} onClick={onSave}>Save Changes</Button>
      </div>
    </div>
  );
}
