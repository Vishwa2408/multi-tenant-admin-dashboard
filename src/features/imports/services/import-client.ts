
import { apiRequest } from "@/lib/api/client";

import type {
    ImportEmployeeRow,
    ImportJob,
    ImportSummary,
} from "@/features/imports/types/import";

interface CreateImportPayload {
    rows: ImportEmployeeRow[];
    organizationId?: string;
}

// Create an import job and generate CSV preview.
export const createImport = async (
    payload: CreateImportPayload
): Promise<ImportJob> => {
    return apiRequest<ImportJob>("/imports", {
        method: "POST",
        data: payload,
    });
};

// Get the latest import job and progress.
export const getImportProgress = async (
    jobId: string,
    signal?: AbortSignal
): Promise<ImportJob> => {
    return apiRequest<ImportJob>(
        `/imports/${encodeURIComponent(jobId)}`,
        {
            method: "GET",
            signal,
        }
    );
};

// Start processing the import job.
export const processImport = async (
    jobId: string
): Promise<ImportSummary> => {
    return apiRequest<ImportSummary>(
        `/imports/${encodeURIComponent(jobId)}/process`,
        {
            method: "POST",
        }
    );
};

// Cancel an ongoing import.
export const cancelImport = async (
    jobId: string
): Promise<ImportSummary> => {
    return apiRequest<ImportSummary>(
        `/imports/${encodeURIComponent(jobId)}/cancel`,
        {
            method: "POST",
        }
    );
};

// Retry only failed import rows.
export const retryImport = async (
    jobId: string
): Promise<ImportSummary> => {
    return apiRequest<ImportSummary>(
        `/imports/${encodeURIComponent(jobId)}/retry`,
        {
            method: "POST",
        }
    );
};