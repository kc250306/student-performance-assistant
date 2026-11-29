import type { Level, Severity, Trend } from "@/lib/analysis";

export const SUBJECT_COLORS: Record<string, string> = {
  Mathematics: "var(--series-1)",
  Physics: "var(--series-2)",
  Chemistry: "var(--series-3)",
  "Computer Science": "var(--series-4)",
};
const FALLBACK = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)"];
export const colorFor = (subject: string, i = 0) => SUBJECT_COLORS[subject] ?? FALLBACK[i % FALLBACK.length];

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
  return <span className={`badge ${cls}`}>{arrow} {trend[0].toUpperCase() + trend.slice(1)}{slope !== undefined ? ` (${slope > 0 ? "+" : ""}${slope}/exam)` : ""}</span>;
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

export function Stats({ items }: { items: { label: string; value: React.ReactNode; hint?: React.ReactNode }[] }) {
  return (
    <div className="stats">
      {items.map((it) => (
        <div className="stat" key={it.label}>
          <div className="label">{it.label}</div>
          <div className="value">{it.value}</div>
          {it.hint ? <div className="hint">{it.hint}</div> : null}
        </div>
      ))}
    </div>
  );
}
