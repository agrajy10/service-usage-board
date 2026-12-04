import {
  createSortedRowModel,
  rowSortingFeature,
  sortFn_basic,
  tableFeatures,
  type ColumnDef,
} from "@tanstack/react-table";
import {
  formatCount,
  formatCost,
  formatRate,
  formatReportingDate,
  getCostPerThousandRequests,
  type DailyUsage,
  type ServiceUsageMetric,
} from "@/lib/service-usage";

export const serviceUsageTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
});
const sharedColumns: ColumnDef<typeof serviceUsageTableFeatures, DailyUsage>[] = [
  {
    accessorKey: "service",
    header: "Service",
    cell: ({ row }) => row.original.service,
  },
  {
    accessorKey: "region",
    header: "Region",
    cell: ({ row }) => row.original.region,
  },
  {
    accessorKey: "date",
    header: "Reporting date",
    enableSorting: true,
    sortFn: sortFn_basic,
    cell: ({ row }) => {
      const { date } = row.original;
      return <time dateTime={date} className="whitespace-nowrap">{formatReportingDate(date)}</time>;
    },
  },
];
const requestsColumn: ColumnDef<typeof serviceUsageTableFeatures, DailyUsage> = {
  id: "requests",
  accessorFn: (row) => row.record.requests,
  header: "Total request",
  enableSorting: true,
  sortFn: sortFn_basic,
  cell: ({ row }) => formatCount(row.original.record.requests),
};
const errorColumns: typeof sharedColumns = [
  ...sharedColumns,
  {
    accessorKey: "errorRate",
    header: "Error rate",
    enableSorting: true,
    sortFn: sortFn_basic,
    sortUndefined: "last",
    cell: ({ row }) => {
      const { errorRate, record } = row.original;
      return errorRate === undefined ? (
        "—"
      ) : (
        <>
          {formatRate(errorRate)}
          <span className="block text-xs text-muted-foreground">
            {formatCount(record.errors)} errors
          </span>
        </>
      );
    },
  },
  requestsColumn,
];
const costColumns: typeof sharedColumns = [
  ...sharedColumns,
  requestsColumn,
  {
    id: "unitCost",
    accessorFn: ({ record }) => getCostPerThousandRequests(record.cost_usd, record.requests),
    header: "Cost per 1,000 requests",
    enableSorting: true,
    sortFn: sortFn_basic,
    sortUndefined: "last",
    cell: ({ getValue }) => {
      const cost = getValue();
      return typeof cost === "number" ? formatCost(cost) : "—";
    },
  },
];

export const serviceUsageColumns = {
  errorRate: errorColumns,
  unitCost: costColumns,
} satisfies Record<ServiceUsageMetric, typeof sharedColumns>;
