import { useMemo } from "react";
import { buildServiceUsageRows } from "@/lib/service-usage";

export function useServiceUsageRows(records: Parameters<typeof buildServiceUsageRows>[0]) {
  return useMemo(() => buildServiceUsageRows(records), [records]);
}
