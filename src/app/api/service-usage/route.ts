import serviceUsage from "@/data/service-usage.json";
import type { ServiceUsageResponse } from "@/lib/service-usage";

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const service = params.get("service");

  const rows: ServiceUsageResponse = serviceUsage.filter((row) =>
    service === null || row.service === service
  );

  return Response.json(rows);
}
