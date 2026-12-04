import { useMemo } from "react";
import { defineChart, lineY } from "@tanstack/charts";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { Chart } from "@tanstack/react-charts";
import { formatCost, formatDay, formatRate, type buildServiceUsageTrend, type ServiceUsageMetric } from "@/lib/service-usage";

const palette = [
  "#087e79", "#2563eb", "#bd471b", "#7c3aed",
  "#b12d73", "#457128", "#8a580b", "#45566d",
];

type Props = {
  trend: ReturnType<typeof buildServiceUsageTrend>;
  metric: ServiceUsageMetric;
  service?: string;
  status?: { message: string; role: "status" | "alert" };
};

export function ServiceUsageChart({ trend, metric, service, status }: Props) {
  const { days, series } = trend;
  const label = metric === "unitCost" ? "Cost per 1,000 requests" : "Error rate";
  const format = metric === "unitCost" ? formatCost : formatRate;
  const title = service ? `${label} for ${service}` : `${label} by service`;

  const chart = useMemo(() => {
    const visibleSeries = series.map((entry, index) => ({
      ...entry,
      color: palette[index % palette.length],
    })).filter(({ points }) => points.some((point) => point[metric] !== undefined));
    if (visibleSeries.length === 0) return undefined;

    const last = days.length - 1;
    const tickCount = Math.min(days.length, 5);
    const ticks = Array.from({ length: tickCount }, (_, index) =>
      Math.round((index * last) / Math.max(1, tickCount - 1)),
    );

    const definition = defineChart({
      marks: visibleSeries.map(({ service, points, color }) => lineY(points, {
        id: service,
        x: "index",
        y: (point) => point[metric],
        stroke: color,
        strokeWidth: 2,
        points: true,
      })),
      scales: {
        x: {
          scale: scaleLinear().domain([0, Math.max(1, last)]),
          axis: { ticks: { values: ticks, format: (index) => formatDay(days[index]) } },
        },
        y: {
          scale: scaleLinear,
          grid: true,
          axis: { ticks: { count: 5, format } },
        },
      },
    }, {
      keyboard: true,
      tooltip: {
        use: tooltip,
        format: ({ markId, datum, yValue }) => markId + " · " + formatDay(datum.date) + " · " + format(yValue),
      },
    });
    return { definition, visibleSeries };
  }, [days, series, metric, format]);

  return (
    <div className="min-w-0">
      <h3 className="mb-3 text-lg font-semibold">{title}</h3>
      <div>
        {chart ? (
          <>
            <Chart definition={chart.definition} initialWidth={640} height={280}
              ariaLabel={title + " over time"} />
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground" aria-label="Services shown">
              {chart.visibleSeries.map(({ service, color }) => (
                <li key={service} className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="h-0.5 w-4 rounded-full" style={{ backgroundColor: color }} />
                  {service}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p role={status?.role} className="py-8 text-center text-sm text-muted-foreground">
            {status?.message ?? "No trend data available for this selection."}
          </p>
        )}
      </div>
    </div>
  );
}
