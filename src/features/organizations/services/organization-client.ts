import { apiRequest } from "@/lib/api/client";

import type {
    Organization,
    CreateOrganizationInput,
    UpdateOrganizationInput,
} from "@/types/organization";

// Fetch organizations available to the logged-in user.
export const fetchOrganizations = (): Promise<Organization[]> => {
    return apiRequest<Organization[]>("/organizations");
};

// Create an organization. Super Admin only.
export const createOrganization = (
    input: CreateOrganizationInput
): Promise<Organization> => {
    return apiRequest<Organization>("/organizations", {
        method: "POST",
        data: input,
    });
};

// Update an organization. Super Admin only.
export const updateOrganization = (
    organizationId: string,
    input: UpdateOrganizationInput
): Promise<Organization> => {
    return apiRequest<Organization>(
        `/organizations/${encodeURIComponent(organizationId)}`,
        {
            method: "PATCH",
            data: input,
        }
    );
};
