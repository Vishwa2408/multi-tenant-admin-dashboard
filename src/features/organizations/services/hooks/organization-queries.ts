import { useQuery } from "@tanstack/react-query";

import { fetchOrganizations } from "@/features/organizations/services/organization-client";
import type { Organization } from "@/types/organization";

export const useOrganizations = (userId?: string) => {
    return useQuery<Organization[]>({
        queryKey: ["organizations", userId],
        queryFn: fetchOrganizations,
        enabled: Boolean(userId),
        staleTime: 60 * 1000,
    });
};