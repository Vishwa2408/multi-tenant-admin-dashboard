
import { apiRequest } from "@/lib/api/client";

import type { Employee } from "@/types/employee";

export interface DashboardSummary {
    totalEmployees: number;
    activeEmployees: number;
    inactiveEmployees: number;
    employeesOnLeave: number;
    totalOrganizations: number;
    recentEmployees: Employee[];
}

interface DashboardParams {
    organizationId?: string | null;
}

export const getDashboardData = (
    params: DashboardParams = {},
    signal?: AbortSignal
): Promise<DashboardSummary> => {
    return apiRequest<DashboardSummary>("/dashboard", {
        method: "GET",
        params: {
            ...(params.organizationId
                ? { organizationId: params.organizationId }
                : {}),
        },
        signal,
    });
};
