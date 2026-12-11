
"use client";

import { useQuery } from "@tanstack/react-query";

import { getDashboardData } from "@/features/dashboard/services/dashboard-client";

export const dashboardKeys = {
    all: ["dashboard"] as const,

    summary: (organizationId?: string | null) =>
        [...dashboardKeys.all, "summary", organizationId ?? "all"] as const,
};

export const useDashboardSummary = (
    organizationId?: string | null
) => {
    return useQuery({
        queryKey: dashboardKeys.summary(organizationId),

        queryFn: ({ signal }) =>
            getDashboardData({ organizationId }, signal),

        staleTime: 0,
        refetchOnWindowFocus: true,
    });
};
