import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";

export type TopicDatum = { name: string; value: number };

export default function TopicDistributionChart({ data }: { data: TopicDatum[] }) {
  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 16, right: 16, top: 10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
          <XAxis type="number" domain={[0, Math.max(0.4, Math.max(...data.map(d=>d.value)))]} hide />
          <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
          <Tooltip />
          <Bar dataKey="value" radius={[4, 4, 4, 4]} fill="hsl(var(--brand-from))" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
