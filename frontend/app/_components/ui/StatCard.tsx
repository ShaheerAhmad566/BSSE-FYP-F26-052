import Icon from "./Icon";

export default function StatCard({ label, value, trend, icon, hint }: { label: string; value: React.ReactNode; trend?: number; icon?: string; hint?: string }) {
  return (
    <div className="card stat">
      <div className="stat-top">
        <span>{label}</span>
        {icon ? <span className="stat-icon"><Icon name={icon} size={18} /></span> : <Icon name="more" className="muted" />}
      </div>
      <div className="stat-bottom">
        <div>
          <div className="big">{value}</div>
          {hint && <div className="tiny muted">{hint}</div>}
        </div>
        {trend !== undefined && (
          <span className={`trend ${trend >= 0 ? "up" : "down"}`}>
            <Icon name={trend >= 0 ? "arrowUp" : "arrowDown"} size={11} stroke={2.6} />{Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
    </div>
  );
}
