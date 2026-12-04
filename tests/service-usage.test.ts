import { expect, test } from "vitest";
import source from "../src/data/service-usage.json";
import { transformServiceUsageResponse } from "../src/lib/service-usage";

test("retains one copy of the October 12 payments-api duplicate", () => {
  const duplicates = source.filter(
    ({ date, service }) => date === "2026-10-12" && service === "payments-api",
  );

  expect(duplicates).toHaveLength(2);
  expect(duplicates[1]).toEqual(duplicates[0]);
  expect(transformServiceUsageResponse(duplicates)).toEqual([duplicates[0]]);
});

test("excludes the October 19 Payments-API label and keeps payments-api", () => {
  const records = source.filter(
    ({ date, service }) =>
      date === "2026-10-19" && service.toLowerCase() === "payments-api",
  );

  expect(records.map(({ service }) => service).sort()).toEqual(["Payments-API", "payments-api"]);
  expect(transformServiceUsageResponse(records)).toEqual(
    records.filter(({ service }) => service === "payments-api"),
  );
});

test.each([
  { date: "2026-10-05", service: "media-resize", invalidValue: { p95_ms: null } },
  { date: "2026-10-09", service: "search", invalidValue: { cost_usd: -130.28 } },
  { date: "2026-10-15", service: "auth-api", invalidValue: { p95_ms: null } },
])("excludes the inconsistent $service record for $date", ({ date, service, invalidValue }) => {
  const record = source.find((row) => row.date === date && row.service === service);

  expect(record).toMatchObject(invalidValue);
  expect(transformServiceUsageResponse([record])).toEqual([]);
});
