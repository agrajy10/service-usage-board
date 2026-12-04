import { useMemo } from "react";
import { buildServiceUsageTrend } from "@/lib/service-usage";

export function useServiceUsageTrend({
  records,
  allRecords,
}: Parameters<typeof buildServiceUsageTrend>[0]) {
  return useMemo(
    () => buildServiceUsageTrend({ records, allRecords }),
    [records, allRecords],
  );
}
