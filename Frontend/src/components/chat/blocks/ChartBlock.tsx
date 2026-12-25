import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { ChartContent } from "@/lib/artifact-content-types";

const tooltipStyle = {
  background: "var(--surface-raised, var(--card))",
  border: "1px solid var(--border)",
  borderRadius: 6,
  fontSize: 12,
};

export function ChartBody({ content }: { content: ChartContent }) {
  const { chart_type, series, data, x_key, x_label, y_label } = content;

  const axes = (
    <>
      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
      <XAxis
        dataKey={x_key}
        tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
        stroke="var(--border)"
        label={
          x_label
            ? { value: x_label, position: "insideBottom", offset: -4, fontSize: 10, fill: "var(--muted-foreground)" }
            : undefined
        }
      />
      <YAxis
        tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
        stroke="var(--border)"
        label={
          y_label
            ? { value: y_label, angle: -90, position: "insideLeft", fontSize: 10, fill: "var(--muted-foreground)" }
            : undefined
        }
      />
      <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--border)", fillOpacity: 0.25 }} />
      <Legend wrapperStyle={{ fontSize: 11 }} />
    </>
  );

  const margin = { top: 4, right: 8, bottom: x_label ? 14 : 0, left: y_label ? -4 : -18 };

  return (
    <div className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        {chart_type === "pie" ? (
          <PieChart>
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Pie
              data={data.map((d) => ({
                name: String(d[x_key]),
                value: Number(d[series[0]?.key ?? "value"] ?? 0),
              }))}
              dataKey="value"
              nameKey="name"
              innerRadius="45%"
              outerRadius="75%"
              paddingAngle={2}
            >
              {data.map((_, i) => (
                <Cell
                  key={i}
                  fill={i % 2 === 0 ? "var(--primary)" : "var(--trace)"}
                  fillOpacity={1 - (i % 4) * 0.15}
                  stroke="var(--background)"
                />
              ))}
            </Pie>
          </PieChart>
        ) : chart_type === "scatter" ? (
          <ScatterChart margin={margin}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              type="number"
              dataKey={x_key}
              name={x_label ?? x_key}
              tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
              stroke="var(--border)"
              label={x_label ? { value: x_label, position: "insideBottom", offset: -4, fontSize: 10, fill: "var(--muted-foreground)" } : undefined}
            />
            <YAxis
              type="number"
              dataKey={series.length === 1 ? series[0].key : "__y"}
              name={y_label ?? "value"}
              tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
              stroke="var(--border)"
              label={y_label ? { value: y_label, angle: -90, position: "insideLeft", fontSize: 10, fill: "var(--muted-foreground)" } : undefined}
            />
            <Tooltip contentStyle={tooltipStyle} cursor={{ strokeDasharray: "3 3" }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <ZAxis range={[40, 40]} />
            {series.map((s) => (
              <Scatter
                key={s.key}
                name={s.label}
                fill={s.color}
                data={data
                  .filter((r) => r[s.key] != null)
                  .map((r) => (series.length === 1 ? r : { ...r, __y: r[s.key] }))}
              />
            ))}
          </ScatterChart>
        ) : chart_type === "line" ? (
          <LineChart data={data} margin={margin}>
            {axes}
            {series.map((s) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={1.5}
                dot={{ r: 2 }}
              />
            ))}
          </LineChart>
        ) : (
          <BarChart data={data} margin={margin}>
            {axes}
            {series.map((s) => (
              <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[3, 3, 0, 0]} />
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
