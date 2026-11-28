import type { Level, Severity, Trend } from "@/lib/analysis";

export const SUBJECT_COLORS: Record<string, string> = {
  Mathematics: "#4c6ef5",
  Physics: "#12b886",
  Chemistry: "#f59f00",
  "Computer Science": "#be4bdb",
};
export const colorFor = (subject: string, i = 0) => SUBJECT_COLORS[subject] ?? ["#4c6ef5", "#12b886", "#f59f00", "#be4bdb", "#fa5252"][i % 5];

export function LevelBadge({ level }: { level: Level }) {
  const cls = level === "Strong" ? "b-good" : level === "Good" ? "b-info" : level === "Needs attention" ? "b-warn" : "b-bad";
  return <span className={`badge ${cls}`}>{level}</span>;
}
export function RiskBadge({ level }: { level: Severity }) {
  const cls = level === "high" ? "b-bad" : level === "medium" ? "b-warn" : "b-good";
  return <span className={`badge ${cls}`}>{level[0].toUpperCase() + level.slice(1)} risk</span>;
}
export function TrendBadge({ trend, slope }: { trend: Trend | "mixed"; slope?: number }) {
  const cls = trend === "improving" ? "b-good" : trend === "declining" ? "b-bad" : trend === "mixed" ? "b-warn" : "b-neutral";
  const arrow = trend === "improving" ? "↑" : trend === "declining" ? "↓" : trend === "mixed" ? "↕" : "→";
  return <span className={`badge ${cls}`}>{arrow} {trend}{slope !== undefined ? ` (${slope > 0 ? "+" : ""}${slope}/exam)` : ""}</span>;
}
export function Kpi({ label, value, hint }: { label: string; value: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="card kpi">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {hint ? <div className="hint">{hint}</div> : null}
    </div>
  );
}
export function Bar({ value, color }: { value: number; color: string }) {
  return <div className="bar"><span style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} /></div>;
}
export function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="muted">n/a</span>;
  const c = value > 0 ? "var(--good)" : value < 0 ? "var(--bad)" : "var(--muted)";
  return <span style={{ color: c, fontVariantNumeric: "tabular-nums" }}>{value > 0 ? "+" : ""}{value}</span>;
}
