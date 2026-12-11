"use client";

import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import {
    cancelImport,
    createImport,
    getImportProgress,
    processImport,
    retryImport,
} from "@/features/imports/services/import-client";

import type {
    ImportEmployeeRow,
} from "@/features/imports/types/import";

interface CreateImportPayload {
    rows: ImportEmployeeRow[];
    organizationId?: string;
}

// Centralized import query keys.
export const importKeys = {
    all: ["imports"] as const,

    detail: (jobId: string) =>
        [...importKeys.all, jobId] as const,
};

const isImportActive = (status?: string): boolean => {
    return status === "READY" || status === "PROCESSING";
};

// Create an import job.
export const useCreateImport = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CreateImportPayload) =>
            createImport(payload),

        onSuccess: (job) => {
            queryClient.setQueryData(
                importKeys.detail(job.id),
                job
            );
        },
    });
};

// Fetch import details and automatically poll while active.
export const useImportProgress = (
    jobId: string | undefined
) => {
    return useQuery({
        queryKey: jobId
            ? importKeys.detail(jobId)
            : [...importKeys.all, "empty"],

        queryFn: ({ signal }) => {
            if (!jobId) {
                throw new Error("Import job ID is required.");
            }

            return getImportProgress(jobId, signal);
        },

        enabled: Boolean(jobId),

        staleTime: 0,

        refetchInterval: (query) => {
            const status = query.state.data?.status;

            return isImportActive(status) ? 1000 : false;
        },

        refetchIntervalInBackground: true,

        retry: 1,
    });
};

// Start import processing.
export const useProcessImport = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (jobId: string) =>
            processImport(jobId),

        onSuccess: async (_summary, jobId) => {
            await queryClient.invalidateQueries({
                queryKey: importKeys.detail(jobId),
            });

            // Refresh employee lists after import processing.
            await queryClient.invalidateQueries({
                queryKey: ["employees"],
            });
        },
    });
};

// Cancel an import.
export const useCancelImport = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (jobId: string) =>
            cancelImport(jobId),

        onSuccess: async (_summary, jobId) => {
            await queryClient.invalidateQueries({
                queryKey: importKeys.detail(jobId),
            });
        },
    });
};

// Retry failed rows.
export const useRetryImport = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (jobId: string) =>
            retryImport(jobId),

        onSuccess: async (_summary, jobId) => {
            await queryClient.invalidateQueries({
                queryKey: importKeys.detail(jobId),
            });
        },
    });
};