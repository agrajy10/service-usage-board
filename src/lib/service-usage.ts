export type UsageRecord = {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number;
};

export type ServiceUsageResponse = UsageRecord[];
export type ServiceUsageMetric = "errorRate" | "unitCost";

function isReportingDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const timestamp = Date.parse(value);
  return (
    Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().slice(0, 10) === value
  );
}

function isUsageRecord(value: unknown): value is UsageRecord {
  return (
    typeof value === "object" &&
    value !== null &&
    "date" in value &&
    isReportingDate(value.date) &&
    "service" in value &&
    typeof value.service === "string" &&
    value.service.trim().length > 0 &&
    "region" in value &&
    typeof value.region === "string" &&
    value.region.trim().length > 0 &&
    "requests" in value &&
    typeof value.requests === "number" &&
    Number.isSafeInteger(value.requests) &&
    value.requests >= 0 &&
    "errors" in value &&
    typeof value.errors === "number" &&
    Number.isSafeInteger(value.errors) &&
    value.errors >= 0 &&
    value.errors <= value.requests &&
    "p95_ms" in value &&
    typeof value.p95_ms === "number" &&
    Number.isFinite(value.p95_ms) &&
    value.p95_ms >= 0 &&
    "cost_usd" in value &&
    typeof value.cost_usd === "number" &&
    Number.isFinite(value.cost_usd) &&
    value.cost_usd >= 0
  );
}

function getUsageRecordId({ date, service, region }: UsageRecord) {
  return date + "/" + service + "/" + region;
}

export function transformServiceUsageResponse(
  payload: unknown,
): ServiceUsageResponse {
  if (!Array.isArray(payload)) {
    throw new Error("Expected service usage records.");
  }
  const records = payload.filter(isUsageRecord);
  const names = new Set(records.map(({ service }) => service));
  const unique = new Map<string, UsageRecord | null>();

  for (const record of records) {
    const canonical = record.service.toLowerCase();
    if (record.service !== canonical && names.has(canonical)) continue;

    const id = getUsageRecordId(record);
    const previous = unique.get(id);
    if (previous === undefined) {
      unique.set(id, record);
    } else if (previous && (
      previous.requests !== record.requests || previous.errors !== record.errors
      || previous.p95_ms !== record.p95_ms || previous.cost_usd !== record.cost_usd
    )) {
      // Discard conflicting copies because the source gives no way to choose one.
      unique.set(id, null);
    }
  }

  return [...unique.values()].filter((record) => record !== null);
}

export type DailyUsage = {
  id: string;
  date: string;
  service: string;
  region: string;
  record: UsageRecord;
  errorRate: number | undefined;
};

export const formatCount = new Intl.NumberFormat("en-US").format;
export const formatRate = (value: number) => value.toFixed(2) + "%";
export const formatCost = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
}).format;

const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const reportingDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export const formatDay = (date: string) => shortDate.format(new Date(date));
export const formatReportingDate = (date: string) =>
  reportingDate.format(new Date(date));

export function getReportingDates(records: readonly UsageRecord[]) {
  return [...new Set(records.map(({ date }) => date))].sort();
}

export function getServiceOptions(records: readonly UsageRecord[]) {
  return [...new Set(records.map(({ service }) => service))].sort();
}

type UsageTotals = Pick<UsageRecord, "requests" | "errors">;

function getErrorRate(record: UsageTotals | undefined) {
  return record && record.requests > 0 ? (100 * record.errors) / record.requests : undefined;
}

export function getCostPerThousandRequests(costUsd: number | undefined, requests: number) {
  return costUsd !== undefined && requests > 0 ? (1_000 * costUsd) / requests : undefined;
}

export function buildServiceUsageRows(records: readonly UsageRecord[]): DailyUsage[] {
  return records.map((record): DailyUsage => ({
    id: getUsageRecordId(record),
    date: record.date,
    service: record.service,
    region: record.region,
    record,
    errorRate: getErrorRate(record),
  }));
}

export function buildServiceUsageTrend({
  records,
  allRecords,
}: {
  records: readonly UsageRecord[];
  allRecords: readonly UsageRecord[];
}) {
  if (records.length === 0) return { days: [], series: [] };
  const services = new Set<string>();
  const dailyTotals = new Map<string, UsageTotals & { costUsd: number }>();
  for (const record of records) {
    services.add(record.service);
    const key = record.date + "/" + record.service;
    const totals = dailyTotals.get(key) ?? { requests: 0, errors: 0, costUsd: 0 };
    totals.requests += record.requests;
    totals.errors += record.errors;
    totals.costUsd += record.cost_usd;
    dailyTotals.set(key, totals);
  }

  const days = getReportingDates(allRecords);
  const series = [...services].sort().map((service) => ({
    service,
    points: days.map((date, index) => {
      const totals = dailyTotals.get(date + "/" + service);
      return {
        date,
        index,
        errorRate: getErrorRate(totals),
        unitCost: getCostPerThousandRequests(totals?.costUsd, totals?.requests ?? 0),
      };
    }),
  }));
  return { days, series };
}
