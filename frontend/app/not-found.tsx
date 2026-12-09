import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card" style={{ textAlign: "center", padding: 60 }}>
      <div className="big">404</div>
      <p className="muted mt8">Yeh page nahi mila</p>
      <Link href="/dashboard" className="btn btn-primary mt16">Dashboard pe jayein</Link>
    </div>
  );
}
