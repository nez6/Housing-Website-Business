"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Pt = { month: string; income: number; spending: number; net: number };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function TrendChart({ data }: { data: Pt[] }) {
  if (!data.some(d => d.income || d.spending)) return <p className="text-sm text-stone-400 py-10 text-center">No activity yet this year.</p>;
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 4, left: 0, bottom: 0 }} barGap={2}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="month" tickFormatter={m => MONTHS[Number(m.slice(5, 7)) - 1]} tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: "#a8a29e" }} axisLine={false} tickLine={false} width={52} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
          <Tooltip formatter={v => `$${Number(v).toLocaleString()}`} cursor={{ fill: "var(--chart-cursor)" }} contentStyle={{ borderRadius: 12, fontSize: 12, background: "var(--surface)", border: "1px solid var(--chart-grid)", color: "var(--color-ink)" }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="income" name="Income" fill="#2f8f6b" radius={[4, 4, 0, 0]} />
          <Bar dataKey="spending" name="Spending" fill="#b8893a" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
