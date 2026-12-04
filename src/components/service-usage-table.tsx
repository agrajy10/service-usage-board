import { flexRender, useTable } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useServiceUsageRows } from "@/hooks/use-service-usage-rows";
import {
  formatCost,
  getCostPerThousandRequests,
  type ServiceUsageMetric,
  type UsageRecord,
} from "@/lib/service-usage";
import { serviceUsageColumns, serviceUsageTableFeatures } from "./service-usage-columns";

export function ServiceUsageTable({ data, metric }: { data: readonly UsageRecord[]; metric: ServiceUsageMetric }) {
  const rows = useServiceUsageRows(data);
  const costs = metric === "unitCost";
  const headingId = costs ? "daily-costs" : "daily-performance";
  const totals = costs ? rows.reduce((total, { record }) => {
    total.cost += record.cost_usd;
    total.requests += record.requests;
    return total;
  }, { cost: 0, requests: 0 }) : undefined;
  const overallUnitCost = totals ? getCostPerThousandRequests(totals.cost, totals.requests) : undefined;
  const table = useTable({
    features: serviceUsageTableFeatures,
    columns: serviceUsageColumns[metric],
    data: rows,
    getRowId: (row) => row.id,
    defaultColumn: { enableSorting: false },
    initialState: { sorting: [{ id: metric, desc: true }] },
    sortDescFirst: true,
    enableMultiSort: false,
    enableSortingRemoval: false,
  });

  return (
    <div>
      <h3 id={headingId} className="mb-3 text-lg font-semibold">
        {costs ? "Daily unit cost" : "Daily performance"}
      </h3>
      {costs && (
        <p className="mb-3 text-sm text-muted-foreground">
          Overall cost per 1,000 requests{" "}
          <strong className="font-semibold text-foreground">
            {overallUnitCost === undefined ? "—" : formatCost(overallUnitCost)}
          </strong>
        </p>
      )}
      <div
        className="max-h-[min(32rem,65vh)] overflow-auto rounded-lg border [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:outline-ring"
        role="region"
        aria-labelledby={headingId}
        tabIndex={0}
      >
        <table
          className="w-full text-sm tabular-nums"
          aria-labelledby={headingId}
        >
          <thead className="sticky top-0 z-10 border-b bg-muted">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const { column } = header;
                  const direction = column.getIsSorted();
                  const SortIcon = direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : ChevronsUpDown;
                  const label = flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                  );
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : undefined}
                      className={
                        header.index < 3
                          ? "px-4 py-3 text-left"
                          : "px-4 py-3 text-right"
                      }
                    >
                      {column.getCanSort() ? (
                        <button
                          type="button"
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm text-right hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                          onClick={column.getToggleSortingHandler()}
                        >
                          {label}
                          <SortIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                        </button>
                      ) : label}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={table.getAllColumns().length} className="px-4 py-6 text-center text-muted-foreground">
                  No usage records available.
                </td>
              </tr>
            )}
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-b last:border-b-0">
                {row.getAllCells().map((cell, index) => {
                  const content = flexRender(
                    cell.column.columnDef.cell,
                    cell.getContext(),
                  );
                  return index === 0 ? (
                    <th
                      key={cell.id}
                      scope="row"
                      className="px-4 py-3 text-left font-medium"
                    >
                      {content}
                    </th>
                  ) : (
                    <td
                      key={cell.id}
                      className={
                        index < 3
                          ? "px-4 py-3 text-left"
                          : "px-4 py-3 text-right"
                      }
                    >
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
