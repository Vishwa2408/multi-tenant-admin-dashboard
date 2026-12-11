import { apiRequest } from "@/lib/api/client";
import type { Organization } from "@/types/organization";

export const fetchOrganizations = () => {
    return apiRequest<Organization[]>("/organizations");
};