"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Pt = { date: string; value: number };

export function LineChartCard({ title, subtitle, data, unit = "", decimals = 2, color = "#b8893a" }: {
  title: string; subtitle?: string; data: Pt[]; unit?: string; decimals?: number; color?: string;
}) {
  const last = data[data.length - 1];
  const fmt = (v: number) => `${v.toLocaleString(undefined, { maximumFractionDigits: decimals })}${unit}`;
  return (
    <div className="card p-6">
      <p className="label mb-1">{title}</p>
      <div className="flex items-baseline gap-3 mb-1">
        <p className="font-serif text-3xl font-bold">{last ? fmt(last.value) : "—"}</p>
        {last && <p className="text-xs text-stone-400">as of {last.date}</p>}
      </div>
      {subtitle && <p className="text-xs text-stone-400 mb-3">{subtitle}</p>}
      <div className="h-44">
        {data.length === 0 ? <p className="text-sm text-stone-400 pt-10 text-center">No data available.</p> : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={`g-${title}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.25} /><stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="date" tickFormatter={d => d.slice(0, 4)} minTickGap={40} tick={{ fontSize: 10, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
              <YAxis domain={["auto", "auto"]} tick={{ fontSize: 10, fill: "#a8a29e" }} axisLine={false} tickLine={false} width={44} tickFormatter={v => v.toLocaleString(undefined, { maximumFractionDigits: 1 })} />
              <Tooltip formatter={(v) => fmt(Number(v))} labelStyle={{ fontSize: 11 }} contentStyle={{ borderRadius: 12, fontSize: 12, background: "var(--surface)", border: "1px solid var(--chart-grid)", color: "var(--color-ink)" }} />
              <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2} fill={`url(#g-${title})`} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

export function ScoreBars({ rows, selected }: { rows: { code: string; name: string; score: number }[]; selected?: string }) {
  return (
    <div style={{ height: rows.length * 30 + 20 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 24, left: 8, bottom: 0 }}>
          <XAxis type="number" domain={[0, 100]} hide />
          <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v) => [`${v} / 100`, "Score"]} cursor={{ fill: "var(--chart-cursor)" }} contentStyle={{ borderRadius: 12, fontSize: 12, background: "var(--surface)", border: "1px solid var(--chart-grid)", color: "var(--color-ink)" }} />
          <Bar dataKey="score" radius={[0, 8, 8, 0]} label={{ position: "right", fontSize: 11, fill: "#78716c" }}>
            {rows.map(r => <Cell key={r.code} fill={r.code === selected ? "var(--color-ink)" : "#b8893a"} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
