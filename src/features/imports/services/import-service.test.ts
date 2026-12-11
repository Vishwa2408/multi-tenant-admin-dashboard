
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

import type { AuthUser } from "@/types/auth";
import type { ImportEmployeeRow } from "@/features/imports/types/import";

vi.mock("server-only", () => ({}));

import { getDatabase } from "@/lib/server/mock-db/database";
import {
    cancelImportJob,
    createImportJob,
    getImportJob,
    getImportSummary,
    processImportJob,
    retryFailedImportRows,
} from "@/lib/server/services/import-service";

const orgAdmin: AuthUser = {
    id: "test-admin",
    email: "admin@test.com",
    name: "Test Admin",
    role: "ORG_ADMIN",
    organizationId: "org_001",
};

const viewer: AuthUser = {
    id: "test-viewer",
    email: "viewer@test.com",
    name: "Test Viewer",
    role: "VIEWER",
    organizationId: "org_001",
};

const superAdmin: AuthUser = {
    id: "test-super-admin",
    email: "superadmin@test.com",
    name: "Super Admin",
    role: "SUPER_ADMIN",
    organizationId: null
};

const createValidRow = (
    index = 1,
    overrides: Partial<ImportEmployeeRow> = {},
): ImportEmployeeRow => ({
    firstName: `Test${index}`,
    lastName: "Employee",
    email: `test.employee.${index}@example.com`,
    department: "Engineering",
    designation: "Software Engineer",
    role: "VIEWER",
    status: "ACTIVE",
    joiningDate: "2026-01-15",
    ...overrides,
});

describe("Import Service", () => {
    let originalEmployeeCount: number;
    let originalOrg001Count: number;
    let originalOrg002Count: number;

    beforeEach(() => {
        vi.unstubAllEnvs();

        const database = getDatabase();

        originalEmployeeCount = database.employees.length;

        originalOrg001Count =
            database.organizations.find((org) => org.id === "org_001")!
                .employeeCount;

        originalOrg002Count =
            database.organizations.find((org) => org.id === "org_002")!
                .employeeCount;

        database.imports.clear();
    });

    afterEach(() => {
        const database = getDatabase();

        database.employees.splice(originalEmployeeCount);

        database.organizations.find(
            (org) => org.id === "org_001",
        )!.employeeCount = originalOrg001Count;

        database.organizations.find(
            (org) => org.id === "org_002",
        )!.employeeCount = originalOrg002Count;

        database.imports.clear();

        vi.unstubAllEnvs();
    });

    describe("createImportJob", () => {
        it("creates an import job for an organization admin", () => {
            const job = createImportJob(orgAdmin, [
                createValidRow(),
            ]);

            expect(job.status).toBe("READY");
            expect(job.total).toBe(1);
            expect(job.organizationId).toBe("org_001");
            expect(job.userId).toBe(orgAdmin.id);
            expect(job.rows[0].status).toBe("PENDING");
        });

        it("rejects an empty import", () => {
            expect(() =>
                createImportJob(orgAdmin, []),
            ).toThrowError(
                expect.objectContaining({
                    code: "EMPTY_IMPORT",
                }),
            );
        });

        it("rejects imports containing more than 10,000 rows", () => {
            const rows = Array.from(
                { length: 10001 },
                (_, index) => createValidRow(index),
            );

            expect(() =>
                createImportJob(orgAdmin, rows),
            ).toThrowError(
                expect.objectContaining({
                    code: "IMPORT_LIMIT_EXCEEDED",
                }),
            );
        });

        it("rejects Viewer users from creating imports", () => {
            expect(() =>
                createImportJob(viewer, [createValidRow()]),
            ).toThrow();
        });

        it("requires Super Admin to select an organization", () => {
            expect(() =>
                createImportJob(superAdmin, [createValidRow()]),
            ).toThrowError(
                expect.objectContaining({
                    code: "ORGANIZATION_REQUIRED",
                }),
            );
        });

        it("rejects an invalid organization for Super Admin", () => {
            expect(() =>
                createImportJob(
                    superAdmin,
                    [createValidRow()],
                    "invalid-org",
                ),
            ).toThrowError(
                expect.objectContaining({
                    code: "ORGANIZATION_NOT_FOUND",
                }),
            );
        });
    });

    describe("getImportJob and getImportSummary", () => {
        it("returns an import job owned by the user", () => {
            const job = createImportJob(orgAdmin, [
                createValidRow(),
            ]);

            expect(getImportJob(orgAdmin, job.id).id).toBe(job.id);
        });

        it("does not expose another user's import job", () => {
            const job = createImportJob(orgAdmin, [
                createValidRow(),
            ]);

            const anotherAdmin: AuthUser = {
                ...orgAdmin,
                id: "another-admin",
            };

            expect(() =>
                getImportJob(anotherAdmin, job.id),
            ).toThrowError(
                expect.objectContaining({
                    code: "IMPORT_NOT_FOUND",
                }),
            );
        });

        it("returns correct import summary counters", () => {
            const job = createImportJob(orgAdmin, [
                createValidRow(1),
                createValidRow(2),
            ]);

            const summary = getImportSummary(orgAdmin, job.id);

            expect(summary.total).toBe(2);
            expect(summary.processed).toBe(0);
            expect(summary.successful).toBe(0);
        });
    });

    describe("processImportJob", () => {
        it("imports valid employees successfully", async () => {
            const database = getDatabase();
            const job = createImportJob(orgAdmin, [
                createValidRow(1),
                createValidRow(2),
            ]);

            const summary = await processImportJob(
                orgAdmin,
                job.id,
            );

            expect(summary.status).toBe("COMPLETED");
            expect(summary.successful).toBe(2);
            expect(summary.processed).toBe(2);

            expect(
                database.employees.filter(
                    (employee) =>
                        employee.email.startsWith("test.employee."),
                ),
            ).toHaveLength(2);
        });

        it("detects duplicate emails", async () => {
            const database = getDatabase();

            const existingEmail = database.employees[0].email;

            const job = createImportJob(orgAdmin, [
                createValidRow(1, {
                    email: existingEmail,
                }),
            ]);

            const summary = await processImportJob(
                orgAdmin,
                job.id,
            );

            expect(summary.status).toBe("COMPLETED_WITH_ERRORS");
            expect(summary.duplicates).toBe(1);
            expect(summary.successful).toBe(0);
        });

        it("assigns imported employees to the authorized organization", async () => {
            const database = getDatabase();

            const job = createImportJob(orgAdmin, [
                createValidRow(),
            ]);

            await processImportJob(orgAdmin, job.id);

            const employee = database.employees.find(
                (item) =>
                    item.email === "test.employee.1@example.com",
            );

            expect(employee?.organizationId).toBe("org_001");
        });

        it("marks invalid rows as failed", async () => {
            const job = createImportJob(orgAdmin, [
                createValidRow(1, {
                    email: "invalid-email",
                }),
            ]);

            const summary = await processImportJob(
                orgAdmin,
                job.id,
            );

            expect(summary.status).toBe("COMPLETED_WITH_ERRORS");
            expect(summary.failed).toBe(1);
        });

        it("does not process a cancelled import", async () => {
            const job = createImportJob(orgAdmin, [
                createValidRow(),
            ]);

            cancelImportJob(orgAdmin, job.id);

            await expect(
                processImportJob(orgAdmin, job.id),
            ).rejects.toMatchObject({
                code: "IMPORT_CANCELLED",
            });
        });

        it("returns the existing summary for a completed import", async () => {
            const job = createImportJob(orgAdmin, [
                createValidRow(),
            ]);

            const first = await processImportJob(
                orgAdmin,
                job.id,
            );

            const second = await processImportJob(
                orgAdmin,
                job.id,
            );

            expect(second).toEqual(first);
        });
    });

    describe("cancelImportJob", () => {
        it("cancels an import that is ready", () => {
            const job = createImportJob(orgAdmin, [
                createValidRow(),
            ]);

            const summary = cancelImportJob(
                orgAdmin,
                job.id,
            );

            expect(summary.status).toBe("CANCELLED");
        });

        it("rejects cancellation after completion", async () => {
            const job = createImportJob(orgAdmin, [
                createValidRow(),
            ]);

            await processImportJob(orgAdmin, job.id);

            expect(() =>
                cancelImportJob(orgAdmin, job.id),
            ).toThrowError(
                expect.objectContaining({
                    code: "IMPORT_CANNOT_CANCEL",
                }),
            );
        });
    });

    describe("retryFailedImportRows", () => {
        it("rejects retry when there are no retryable rows", async () => {
            const job = createImportJob(orgAdmin, [
                createValidRow(),
            ]);

            await processImportJob(orgAdmin, job.id);

            expect(() =>
                retryFailedImportRows(orgAdmin, job.id),
            ).toThrowError(
                expect.objectContaining({
                    code: "NO_RETRYABLE_ROWS",
                }),
            );
        });

        it("preserves successful rows when retrying failed rows", () => {
            const job = createImportJob(orgAdmin, [
                createValidRow(1),
                createValidRow(2, {
                    email: "invalid-email",
                }),
            ]);

            job.rows[0].status = "SUCCESS";
            job.rows[0].employeeId = "existing-employee";
            job.rows[1].status = "FAILED";
            job.failed = 1;
            job.successful = 1;
            job.status = "FAILED";

            retryFailedImportRows(orgAdmin, job.id);

            expect(job.rows[0].status).toBe("SUCCESS");
            expect(job.rows[0].employeeId).toBe(
                "existing-employee",
            );
            expect(job.rows[1].status).toBe("PENDING");
            expect(job.successful).toBe(1);
            expect(job.failed).toBe(0);
            expect(job.status).toBe("READY");
        });
    });

    describe("7,000 record failure and retry", () => {
        it("preserves successful records and does not duplicate them after retry", async () => {
            vi.stubEnv("MOCK_IMPORT_FAIL_AFTER", "7000");

            const database = getDatabase();

            const rows = Array.from(
                { length: 7001 },
                (_, index) => createValidRow(index + 1),
            );

            const job = createImportJob(orgAdmin, rows);

            await expect(
                processImportJob(orgAdmin, job.id),
            ).rejects.toMatchObject({
                code: "SIMULATED_IMPORT_FAILURE",
            });

            expect(job.status).toBe("FAILED");
            expect(job.successful).toBe(7000);
            expect(job.failureInjected).toBe(true);

            const successfulBeforeRetry = database.employees.filter(
                (employee) =>
                    employee.email.startsWith("test.employee."),
            ).length;

            expect(successfulBeforeRetry).toBe(7000);

            retryFailedImportRows(orgAdmin, job.id);

            const summary = await processImportJob(
                orgAdmin,
                job.id,
            );

            expect(summary.successful).toBe(7001);
            expect(summary.status).toBe("COMPLETED");

            const importedEmployees = database.employees.filter(
                (employee) =>
                    employee.email.startsWith("test.employee."),
            );

            expect(importedEmployees).toHaveLength(7001);

            const uniqueEmails = new Set(
                importedEmployees.map((employee) => employee.email),
            );

            expect(uniqueEmails.size).toBe(7001);
        });
    });
});
