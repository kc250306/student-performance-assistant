"use client";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { colorFor } from "./ui";

const short = (s: string) => (s === "Computer Science" ? "Comp. Sci." : s);
const CURSOR = { fill: "var(--surface-2)", opacity: 0.7 };
const AXIS = { tickLine: false, axisLine: false } as const;

type TipEntry = { name?: string | number; value?: number | string; color?: string; payload?: Record<string, unknown> };
function Tip({ active, payload, label, unit = "%", colorKey }: { active?: boolean; payload?: TipEntry[]; label?: string | number; unit?: string; colorKey?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      <div className="t">{label}</div>
      {payload.map((p, i) => (
        <div className="r" key={i}>
          <i style={{ background: (colorKey && (p.payload?.[colorKey] as string)) || p.color }} />
          {p.name}<b>{p.value}{unit}</b>
        </div>
      ))}
    </div>
  );
}

export function Legend({ items, line = false }: { items: { label: string; color: string }[]; line?: boolean }) {
  return (
    <div className="chart-legend">
      {items.map((it) => <span key={it.label}><i className={line ? "line" : ""} style={{ background: it.color }} />{it.label}</span>)}
    </div>
  );
}

export function SubjectVsClassChart({ data }: { data: { subject: string; student: number; classAvg: number }[] }) {
  return (
    <>
      <Legend items={[{ label: "Student", color: "var(--series-1)" }, { label: "Class average", color: "var(--series-muted)" }]} />
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 16, right: 4, left: -20, bottom: 0 }} barGap={2} barCategoryGap="28%">
          <CartesianGrid vertical={false} />
          <XAxis dataKey="subject" {...AXIS} interval={0} tickFormatter={short} />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} {...AXIS} unit="%" />
          <Tooltip content={<Tip />} cursor={CURSOR} />
          <ReferenceLine y={50} stroke="var(--ref)" strokeDasharray="3 4" strokeOpacity={0.6} />
          <Bar dataKey="student" name="Student" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={28}>
            <LabelList dataKey="student" position="top" className="recharts-text" formatter={(v: number) => Math.round(v)} />
          </Bar>
          <Bar dataKey="classAvg" name="Class average" fill="var(--series-muted)" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </>
  );
}

export function TrendChart({ data, series, height = 240, yLabel = "%" }: { data: Record<string, string | number>[]; series: string[]; height?: number; yLabel?: string }) {
  return (
    <>
      {series.length > 1 ? <Legend line items={series.map((s, i) => ({ label: s, color: colorFor(s, i) }))} /> : null}
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="exam" {...AXIS} padding={{ left: 12, right: 12 }} />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} {...AXIS} unit={yLabel} />
          <Tooltip content={<Tip unit={yLabel} />} cursor={{ stroke: "var(--border-strong)", strokeWidth: 1 }} />
          {series.map((s, i) => (
            <Line key={s} type="monotone" dataKey={s} stroke={colorFor(s, i)} strokeWidth={2} dot={{ r: 3.5, strokeWidth: 2, fill: "var(--surface)" }} activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--surface)" }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </>
  );
}

export function TopicBarChart({ data }: { data: { topic: string; average: number; weak?: boolean }[] }) {
  const rows = data.map((d) => ({ ...d, fill: (d.weak ?? d.average < 50) ? "var(--st-crit)" : "var(--series-muted)" }));
  return (
    <ResponsiveContainer width="100%" height={Math.max(150, data.length * 34)}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 36, left: 0, bottom: 0 }} barCategoryGap="30%">
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis type="category" dataKey="topic" width={140} {...AXIS} tick={{ fontSize: 12 }} />
        <Tooltip content={<Tip colorKey="fill" />} cursor={CURSOR} />
        <ReferenceLine x={50} stroke="var(--ref)" strokeDasharray="3 4" strokeOpacity={0.6} />
        <Bar dataKey="average" name="Topic average" radius={[0, 4, 4, 0]} background={{ fill: "var(--surface-2)", radius: 4 }}>
          {rows.map((d) => <Cell key={d.topic} fill={d.fill} />)}
          <LabelList dataKey="average" position="right" className="recharts-text" formatter={(v: number) => `${Math.round(v)}%`} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DistributionChart({ data }: { data: { name: string; count: number; color: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 20, right: 4, left: -28, bottom: 0 }} barCategoryGap="30%">
        <CartesianGrid vertical={false} />
        <XAxis dataKey="name" {...AXIS} interval={0} tick={{ fontSize: 11.5 }} tickFormatter={(s: string) => (s === "Needs attention" ? "Attention" : s)} />
        <YAxis allowDecimals={false} {...AXIS} />
        <Tooltip content={<Tip unit="" colorKey="color" />} cursor={CURSOR} />
        <Bar dataKey="count" name="Students" radius={[4, 4, 0, 0]} maxBarSize={40}>
          {data.map((d) => <Cell key={d.name} fill={d.color} />)}
          <LabelList dataKey="count" position="top" className="recharts-text" />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SubjectAverageChart({ data }: { data: { subject: string; average: number; latest: number }[] }) {
  return (
    <>
      <Legend items={[{ label: "Average, all exams", color: "var(--series-1)" }, { label: "Latest exam", color: "var(--series-muted)" }]} />
      <ResponsiveContainer width="100%" height={216}>
        <BarChart data={data} margin={{ top: 16, right: 4, left: -20, bottom: 0 }} barGap={2} barCategoryGap="28%">
          <CartesianGrid vertical={false} />
          <XAxis dataKey="subject" {...AXIS} interval={0} tickFormatter={short} tick={{ fontSize: 11.5 }} />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} {...AXIS} unit="%" />
          <Tooltip content={<Tip />} cursor={CURSOR} />
          <Bar dataKey="average" name="Average" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={24} />
          <Bar dataKey="latest" name="Latest exam" fill="var(--series-muted)" radius={[4, 4, 0, 0]} maxBarSize={24} />
        </BarChart>
      </ResponsiveContainer>
    </>
  );
}
