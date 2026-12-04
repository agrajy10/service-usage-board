"use client";

import { useQuery } from "@tanstack/react-query";
import { transformServiceUsageResponse } from "@/lib/service-usage";

type UsageFilters = {
  service?: string;
};

export function useServiceUsage(filters?: UsageFilters | null) {
  const service = filters?.service;
  const url = service
    ? "/api/service-usage?" + new URLSearchParams({ service }).toString()
    : "/api/service-usage";

  return useQuery({
    queryKey: ["service-usage", filters === null ? null : service ?? ""],
    enabled: filters !== null,
    queryFn: async ({ signal }) => {
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error("Couldn’t load service usage.");

      const payload: unknown = await response.json();
      return transformServiceUsageResponse(payload);
    },
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
