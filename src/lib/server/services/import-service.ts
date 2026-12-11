import "server-only";

import { randomUUID } from "node:crypto";

import type { AuthUser } from "@/types/auth";
import type { Employee } from "@/types/employee";

import type {
    ImportEmployeeRow,
    ImportJob,
    ImportRowResult,
    ImportSummary,
} from "@/features/imports/types/import";

import { createEmployeeSchema } from "@/features/employees/schemas/employee-schema";
import { getDatabase } from "@/lib/server/mock-db/database";

import {
    requireAuthentication,
    requireRole,
} from "@/lib/permissions/authorization";

export class ImportServiceError extends Error {
    statusCode: number;
    code: string;

    constructor(
        message: string,
        statusCode = 400,
        code = "IMPORT_ERROR"
    ) {
        super(message);
        this.name = "ImportServiceError";
        this.statusCode = statusCode;
        this.code = code;
    }
}

const BATCH_SIZE = 100;

const isImportCancelled = (job: ImportJob): boolean => {
    return job.status === "CANCELLED";
};

const getAuthorizedOrganizationId = (
    user: AuthUser,
    requestedOrganizationId?: string
): string => {
    requireAuthentication(user);
    requireRole(user, ["SUPER_ADMIN", "ORG_ADMIN"]);

    const database = getDatabase();

    if (user.role === "SUPER_ADMIN") {
        if (!requestedOrganizationId) {
            throw new ImportServiceError(
                "Please select an organization.",
                400,
                "ORGANIZATION_REQUIRED"
            );
        }

        const organization = database.organizations.find(
            (item) => item.id === requestedOrganizationId
        );

        if (!organization) {
            throw new ImportServiceError(
                "Organization not found.",
                404,
                "ORGANIZATION_NOT_FOUND"
            );
        }

        return organization.id;
    }

    if (!user.organizationId) {
        throw new ImportServiceError(
            "Your account is not assigned to an organization.",
            403,
            "ORGANIZATION_ACCESS_DENIED"
        );
    }

    return user.organizationId;
};

const getJobForUser = (
    user: AuthUser,
    jobId: string
): ImportJob => {
    requireAuthentication(user);

    const job = getDatabase().imports.get(jobId);

    if (!job || job.userId !== user.id) {
        throw new ImportServiceError(
            "Import job not found.",
            404,
            "IMPORT_NOT_FOUND"
        );
    }

    if (
        user.role !== "SUPER_ADMIN" &&
        job.organizationId !== user.organizationId
    ) {
        throw new ImportServiceError(
            "You do not have access to this import.",
            403,
            "IMPORT_ACCESS_DENIED"
        );
    }

    return job;
};

const getSummary = (job: ImportJob): ImportSummary => ({
    id: job.id,
    status: job.status,
    total: job.total,
    successful: job.successful,
    failed: job.failed,
    skipped: job.skipped,
    duplicates: job.duplicates,
    processed:
        job.successful +
        job.failed +
        job.skipped +
        job.duplicates,
});

const getRowErrors = (row: ImportEmployeeRow): string[] => {
    const { error } = createEmployeeSchema.validate(row, {
        abortEarly: false,
        convert: true,
        stripUnknown: false,
    });

    if (!error) {
        return [];
    }

    return error.details.map((detail) => detail.message);
};

export const createImportJob = (
    user: AuthUser,
    rows: ImportEmployeeRow[],
    requestedOrganizationId?: string
): ImportJob => {
    const organizationId = getAuthorizedOrganizationId(
        user,
        requestedOrganizationId
    );

    if (!Array.isArray(rows) || rows.length === 0) {
        throw new ImportServiceError(
            "The CSV file does not contain any employee rows.",
            400,
            "EMPTY_IMPORT"
        );
    }

    if (rows.length > 10000) {
        throw new ImportServiceError(
            "A maximum of 10,000 rows can be imported at once.",
            400,
            "IMPORT_LIMIT_EXCEEDED"
        );
    }

    const database = getDatabase();

    const rowResults: ImportRowResult[] = rows.map((row, index) => {
        const errors = getRowErrors(row);

        return {
            rowNumber: index + 2,
            data: row,
            status: errors.length > 0 ? "FAILED" : "PENDING",
            errors,
        };
    });

    const job: ImportJob = {
        id: randomUUID(),
        userId: user.id,
        organizationId,
        status: "READY",
        rows: rowResults,
        total: rowResults.length,
        successful: 0,
        failed: rowResults.filter(
            (row) => row.status === "FAILED"
        ).length,
        skipped: 0,
        duplicates: 0,
        failureInjected: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    database.imports.set(job.id, job);

    return job;
};

export const getImportJob = (
    user: AuthUser,
    jobId: string
): ImportJob => {
    return getJobForUser(user, jobId);
};

export const getImportSummary = (
    user: AuthUser,
    jobId: string
): ImportSummary => {
    return getSummary(getJobForUser(user, jobId));
};

export const processImportJob = async (
    user: AuthUser,
    jobId: string
): Promise<ImportSummary> => {
    const job = getJobForUser(user, jobId);
    const database = getDatabase();

    if (job.status === "PROCESSING") {
        throw new ImportServiceError(
            "This import is already processing.",
            409,
            "IMPORT_ALREADY_PROCESSING"
        );
    }

    if (
        job.status === "COMPLETED" ||
        job.status === "COMPLETED_WITH_ERRORS"
    ) {
        return getSummary(job);
    }

    if (job.status === "CANCELLED") {
        throw new ImportServiceError(
            "This import has been cancelled.",
            409,
            "IMPORT_CANCELLED"
        );
    }

    job.status = "PROCESSING";
    job.updatedAt = new Date().toISOString();

    try {
        const existingEmails = new Set(
            database.employees.map((employee) =>
                employee.email.trim().toLowerCase()
            )
        );

        const organization = database.organizations.find(
            (item) => item.id === job.organizationId
        );

        if (!organization) {
            throw new ImportServiceError(
                "Organization not found.",
                404,
                "ORGANIZATION_NOT_FOUND"
            );
        }

        const pendingRows = job.rows.filter(
            (row) => row.status === "PENDING"
        );

        const failAfter = Number(
            process.env.MOCK_IMPORT_FAIL_AFTER
        );

        const shouldInjectFailure =
            Number.isInteger(failAfter) &&
            failAfter > 0 &&
            !job.failureInjected;

        for (
            let batchStart = 0;
            batchStart < pendingRows.length;
            batchStart += BATCH_SIZE
        ) {
            const batch = pendingRows.slice(
                batchStart,
                batchStart + BATCH_SIZE
            );

            for (const row of batch) {
                if (isImportCancelled(job)) {
                    return getSummary(job);
                }

                const email = row.data.email.trim().toLowerCase();

                if (existingEmails.has(email)) {
                    row.status = "DUPLICATE";
                    row.errors = [
                        "An employee with this email already exists.",
                    ];
                    job.duplicates += 1;
                    continue;
                }

                const { error, value } =
                    createEmployeeSchema.validate(row.data, {
                        abortEarly: false,
                        convert: true,
                        stripUnknown: false,
                    });

                if (error) {
                    row.status = "FAILED";
                    row.errors = error.details.map(
                        (detail) => detail.message
                    );
                    job.failed += 1;
                    continue;
                }

                const employee: Employee = {
                    id: `emp_${randomUUID()}`,
                    organizationId: job.organizationId,
                    ...value,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    version: 1,
                };

                database.employees.push(employee);
                organization.employeeCount += 1;

                existingEmails.add(email);

                row.status = "SUCCESS";
                row.errors = [];
                row.employeeId = employee.id;

                job.successful += 1;

                // Inject a deterministic failure after the configured
                // number of successful records.
                if (
                    shouldInjectFailure &&
                    job.successful >= failAfter
                ) {
                    job.failureInjected = true;

                    throw new ImportServiceError(
                        `Simulated import failure after ${job.successful} successful records.`,
                        500,
                        "SIMULATED_IMPORT_FAILURE"
                    );
                }
            }

            job.updatedAt = new Date().toISOString();

            // Yield so progress polling and cancellation can run.
            await new Promise<void>((resolve) => {
                setTimeout(resolve, 0);
            });
        }

        if (!isImportCancelled(job)) {
            job.status =
                job.failed > 0 || job.duplicates > 0
                    ? "COMPLETED_WITH_ERRORS"
                    : "COMPLETED";
        }
    } catch (error) {
        job.status = "FAILED";
        job.updatedAt = new Date().toISOString();

        throw error;
    }

    job.updatedAt = new Date().toISOString();

    return getSummary(job);
};

export const cancelImportJob = (
    user: AuthUser,
    jobId: string
): ImportSummary => {
    const job = getJobForUser(user, jobId);

    if (
        job.status !== "PROCESSING" &&
        job.status !== "READY"
    ) {
        throw new ImportServiceError(
            "This import can no longer be cancelled.",
            409,
            "IMPORT_CANNOT_CANCEL"
        );
    }

    job.status = "CANCELLED";
    job.updatedAt = new Date().toISOString();

    return getSummary(job);
};

export const retryFailedImportRows = (
    user: AuthUser,
    jobId: string
): ImportSummary => {
    const job = getJobForUser(user, jobId);

    if (
        job.status === "PROCESSING" ||
        job.status === "READY"
    ) {
        throw new ImportServiceError(
            "Wait until the current import has finished before retrying.",
            409,
            "IMPORT_STILL_PROCESSING"
        );
    }

    // Only retry failed and pending rows.
    // Successful and duplicate rows remain unchanged.
    const retryableRows = job.rows.filter(
        (row) =>
            row.status === "FAILED" ||
            row.status === "PENDING"
    );

    if (retryableRows.length === 0) {
        throw new ImportServiceError(
            "There are no rows available to retry.",
            400,
            "NO_RETRYABLE_ROWS"
        );
    }

    for (const row of retryableRows) {
        row.status = "PENDING";
        row.errors = [];
    }

    job.failed = 0;
    job.status = "READY";
    job.updatedAt = new Date().toISOString();

    return getSummary(job);
};