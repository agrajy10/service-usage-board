"use client";

import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { ServiceUsageChart } from "@/components/service-usage-chart";
import { ServiceUsageTable } from "@/components/service-usage-table";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useServiceUsage } from "@/hooks/use-service-usage";
import { useServiceUsageTrend } from "@/hooks/use-service-usage-trend";
import {
  getServiceOptions,
  type ServiceUsageResponse,
} from "@/lib/service-usage";

const pageClassName = "mx-auto w-[95%] py-12";
const allServices = "ALL";
const emptyRecords: ServiceUsageResponse = [];
const sections = [
  { id: "services-error-rate", title: "Services error rate", metric: "errorRate" },
  { id: "services-costs", title: "Cost per 1,000 requests", metric: "unitCost" },
] as const;

export default function Home() {
  const { data, isPending, isError } = useServiceUsage();
  const [selectedService, setSelectedService] = useState(allServices);
  const serviceOptions = data ? getServiceOptions(data) : [];
  const service = selectedService === allServices ? undefined : selectedService;
  const filtered = useServiceUsage(service ? { service } : null);
  const records = service ? filtered.data : data;
  const trend = useServiceUsageTrend({
    records: records ?? emptyRecords,
    allRecords: data ?? emptyRecords,
  });

  if (isPending) {
    return (
      <main className={pageClassName}>
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <LoaderCircle
            aria-hidden="true"
            className="size-4 motion-safe:animate-spin"
          />
          Loading service usage…
        </p>
      </main>
    );
  }

  if (isError) {
    return (
      <main className={pageClassName}>
        <p role="alert" className="text-sm text-destructive">
          Couldn’t load service usage.
        </p>
      </main>
    );
  }

  const chartStatus = filtered.isError
    ? { message: "Couldn’t load filtered usage.", role: "alert" as const }
    : service && filtered.isPending
      ? { message: "Loading filtered usage…", role: "status" as const }
      : undefined;

  return (
    <main className={pageClassName}>
      <h1 className="text-3xl font-semibold tracking-tight">Service usage</h1>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row">
        <div className="grid gap-2 sm:w-56">
          <label htmlFor="service" className="text-sm font-medium">
            Service
          </label>
          <Select
            value={service ?? allServices}
            onValueChange={setSelectedService}
          >
            <SelectTrigger id="service" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={allServices}>All services</SelectItem>
              {serviceOptions.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {sections.map(({ id, title, metric }) => (
        <section key={id} className="mt-8 rounded-lg border bg-card p-4 sm:p-6" aria-labelledby={id}>
          <h2 id={id} className="text-xl font-semibold">{title}</h2>

          <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <ServiceUsageChart trend={trend} metric={metric} service={service} status={chartStatus} />

            <div className="min-w-0 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
              {filtered.isFetching && (
                <p role="status" className="mb-3 text-sm text-muted-foreground">
                  Loading filtered usage…
                </p>
              )}
              {filtered.isError && (
                <p role="alert" className="mb-3 text-sm text-destructive">
                  Couldn’t load filtered usage.
                </p>
              )}

              {records && (
                <ServiceUsageTable data={records} metric={metric} />
              )}
            </div>
          </div>
        </section>
      ))}
    </main>
  );
}
