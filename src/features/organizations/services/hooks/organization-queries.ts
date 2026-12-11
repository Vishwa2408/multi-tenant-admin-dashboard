import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import {
    fetchOrganizations,
    createOrganization,
    updateOrganization,
} from "@/features/organizations/services/organization-client";

import type {
    Organization,
    CreateOrganizationInput,
    UpdateOrganizationInput,
} from "@/types/organization";

// Fetch organizations available to the logged-in user.
export const useOrganizations = (userId?: string) => {
    return useQuery<Organization[]>({
        queryKey: ["organizations", userId],
        queryFn: fetchOrganizations,
        enabled: Boolean(userId),
        staleTime: 60 * 1000,
    });
};

// Create an organization. Super Admin only.
export const useCreateOrganization = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input: CreateOrganizationInput) =>
            createOrganization(input),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["organizations"],
            });
        },
    });
};

// Update an organization. Super Admin only.
export const useUpdateOrganization = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            organizationId,
            input,
        }: {
            organizationId: string;
            input: UpdateOrganizationInput;
        }) => updateOrganization(organizationId, input),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["organizations"],
            });
        },
    });
};