"use client";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { colorFor } from "./ui";

const short = (s: string) => (s === "Computer Science" ? "Comp. Sci." : s);
const tip = { contentStyle: { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)" }, labelStyle: { color: "var(--text)" } };

export function SubjectVsClassChart({ data }: { data: { subject: string; student: number; classAvg: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barGap={4}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="subject" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 12 }} tickFormatter={short} />
        <YAxis domain={[0, 100]} tickLine={false} axisLine={false} unit="%" />
        <Tooltip {...tip} formatter={(v: number) => `${v}%`} cursor={{ fill: "rgba(128,128,128,0.08)" }} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
        <ReferenceLine y={50} stroke="#fa5252" strokeDasharray="4 4" />
        <Bar dataKey="student" name="Student" fill="#4c6ef5" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => <Cell key={d.subject} fill={colorFor(d.subject, i)} />)}
        </Bar>
        <Bar dataKey="classAvg" name="Class average" fill="#adb5bd" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TrendChart({ data, series, height = 260, yLabel = "%" }: { data: Record<string, string | number>[]; series: string[]; height?: number; yLabel?: string }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="exam" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
        <YAxis domain={[0, 100]} tickLine={false} axisLine={false} unit={yLabel} />
        <Tooltip {...tip} formatter={(v: number) => `${v}${yLabel}`} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
        {series.map((s, i) => (
          <Line key={s} type="monotone" dataKey={s} stroke={colorFor(s, i)} strokeWidth={2.2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function TopicBarChart({ data }: { data: { topic: string; average: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 30)}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid horizontal={false} />
        <XAxis type="number" domain={[0, 100]} tickLine={false} axisLine={false} unit="%" />
        <YAxis type="category" dataKey="topic" width={150} tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
        <Tooltip {...tip} formatter={(v: number) => `${v}%`} cursor={{ fill: "rgba(128,128,128,0.08)" }} />
        <ReferenceLine x={50} stroke="#fa5252" strokeDasharray="4 4" />
        <Bar dataKey="average" name="Topic average" radius={[0, 4, 4, 0]}>
          {data.map((d) => <Cell key={d.topic} fill={d.average < 50 ? "#fa5252" : d.average < 65 ? "#f59f00" : "#12b886"} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DistributionChart({ data }: { data: { name: string; count: number; color: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 12 }} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
        <Tooltip {...tip} cursor={{ fill: "rgba(128,128,128,0.08)" }} />
        <Bar dataKey="count" name="Students" radius={[4, 4, 0, 0]}>
          {data.map((d) => <Cell key={d.name} fill={d.color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SubjectAverageChart({ data }: { data: { subject: string; average: number; latest: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="subject" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 12 }} tickFormatter={short} />
        <YAxis domain={[0, 100]} tickLine={false} axisLine={false} unit="%" />
        <Tooltip {...tip} formatter={(v: number) => `${v}%`} cursor={{ fill: "rgba(128,128,128,0.08)" }} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
        <Bar dataKey="average" name="Average (all exams)" fill="#4c6ef5" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => <Cell key={d.subject} fill={colorFor(d.subject, i)} />)}
        </Bar>
        <Bar dataKey="latest" name="Latest exam" fill="#adb5bd" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
