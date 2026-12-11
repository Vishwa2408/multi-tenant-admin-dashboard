
// @vitest-environment node

import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import { NextRequest } from "next/server";

import { POST } from "./route";

import { getCurrentSession } from "@/lib/server/auth/session";
import { getDatabase } from "@/lib/server/mock-db/database";

vi.mock("@/lib/server/auth/session", () => ({
    getCurrentSession: vi.fn(),
}));

const mockGetCurrentSession = vi.mocked(getCurrentSession);
const database = getDatabase();

const orgAdmin = database.users.find(
    (user) =>
        user.role === "ORG_ADMIN" &&
        user.organizationId === "org_001"
)!;

const viewer = database.users.find(
    (user) =>
        user.role === "VIEWER" &&
        user.organizationId === "org_001"
)!;

const createRequest = (body: unknown) =>
    new NextRequest(
        "http://localhost/api/employees/bulk-delete",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        }
    );

describe("POST /api/employees/bulk-delete", () => {
    let employeesSnapshot: typeof database.employees;

    let organizationCountsSnapshot: Map<
        string,
        {
            employeeCount: number;
            updatedAt: string;
        }
    >;

    let org001EmployeeIds: string[];
    let org002EmployeeId: string;

    beforeEach(() => {
        employeesSnapshot = [...database.employees];

        organizationCountsSnapshot = new Map(
            database.organizations.map((organization) => [
                organization.id,
                {
                    employeeCount: organization.employeeCount,
                    updatedAt: organization.updatedAt,
                },
            ])
        );

        org001EmployeeIds = database.employees
            .filter(
                (employee) =>
                    employee.organizationId === "org_001"
            )
            .slice(0, 3)
            .map((employee) => employee.id);

        org002EmployeeId = database.employees.find(
            (employee) =>
                employee.organizationId === "org_002"
        )!.id;

        mockGetCurrentSession.mockResolvedValue({
            user: orgAdmin,
        } as never);
    });

    afterEach(() => {
        database.employees.splice(
            0,
            database.employees.length,
            ...employeesSnapshot
        );

        database.organizations.forEach((organization) => {
            const snapshot = organizationCountsSnapshot.get(
                organization.id
            );

            if (snapshot) {
                organization.employeeCount =
                    snapshot.employeeCount;

                organization.updatedAt = snapshot.updatedAt;
            }
        });

        vi.clearAllMocks();
    });

    it("returns 401 when the user is unauthenticated", async () => {
        mockGetCurrentSession.mockResolvedValue(null);

        const response = await POST(
            createRequest({
                employeeIds: org001EmployeeIds,
            })
        );

        const body = await response.json();

        expect(response.status).toBe(401);
        expect(body.success).toBe(false);
        expect(body.error.code).toBe("UNAUTHENTICATED");
    });

    it("deletes multiple employees successfully", async () => {
        const response = await POST(
            createRequest({
                employeeIds: org001EmployeeIds,
            })
        );

        const body = await response.json();

        expect(response.status).toBe(200);
        expect(body.success).toBe(true);
        expect(body.data.deletedCount).toBe(3);
        expect(body.data.deletedIds).toEqual(
            org001EmployeeIds
        );

        expect(body.message).toBe(
            "3 employee(s) deleted successfully."
        );

        for (const id of org001EmployeeIds) {
            expect(
                database.employees.some(
                    (employee) => employee.id === id
                )
            ).toBe(false);
        }
    });

    it("returns 400 for malformed JSON", async () => {
        const request = new NextRequest(
            "http://localhost/api/employees/bulk-delete",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: "{ invalid json",
            }
        );

        const response = await POST(request);
        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.error.code).toBe("INVALID_JSON");
    });

    it("returns 400 when the request body is null", async () => {
        const response = await POST(createRequest(null));

        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.error.code).toBe("VALIDATION_ERROR");
    });

    it("returns 400 when the request body is an array", async () => {
        const response = await POST(
            createRequest(org001EmployeeIds)
        );

        expect(response.status).toBe(400);
    });

    it("rejects unexpected request properties", async () => {
        const response = await POST(
            createRequest({
                employeeIds: org001EmployeeIds,
                organizationId: "org_001",
            })
        );

        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.error.code).toBe(
            "INVALID_REQUEST_FIELDS"
        );
    });

    it("returns 400 when employeeIds is missing", async () => {
        const response = await POST(createRequest({}));

        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.error.code).toBe(
            "INVALID_REQUEST_FIELDS"
        );
    });

    it("returns 400 when employeeIds is empty", async () => {
        const response = await POST(
            createRequest({
                employeeIds: [],
            })
        );

        expect(response.status).toBe(400);
    });

    it("returns 400 when more than 100 employees are selected", async () => {
        const response = await POST(
            createRequest({
                employeeIds: Array.from(
                    { length: 101 },
                    (_, index) => `employee-${index}`
                ),
            })
        );

        expect(response.status).toBe(400);
    });

    it("returns 400 when an employee ID is not a string", async () => {
        const response = await POST(
            createRequest({
                employeeIds: [123],
            })
        );

        expect(response.status).toBe(400);
    });

    it("returns 400 when an employee ID is empty", async () => {
        const response = await POST(
            createRequest({
                employeeIds: [" "],
            })
        );

        expect(response.status).toBe(400);
    });

    it("returns 403 when a Viewer tries to bulk delete", async () => {
        mockGetCurrentSession.mockResolvedValue({
            user: viewer,
        } as never);

        const response = await POST(
            createRequest({
                employeeIds: org001EmployeeIds,
            })
        );

        const body = await response.json();

        expect(response.status).toBe(403);
        expect(body.error.code).toBe("FORBIDDEN");
    });

    it("prevents deleting employees from another organization", async () => {
        const response = await POST(
            createRequest({
                employeeIds: [
                    org001EmployeeIds[0],
                    org002EmployeeId,
                ],
            })
        );

        const body = await response.json();

        expect(response.status).toBe(403);
        expect(body.error.code).toBe("FORBIDDEN");

        // Verify that deletion was atomic.
        expect(
            database.employees.some(
                (employee) =>
                    employee.id === org001EmployeeIds[0]
            )
        ).toBe(true);

        expect(
            database.employees.some(
                (employee) =>
                    employee.id === org002EmployeeId
            )
        ).toBe(true);
    });

    it("returns 404 when an employee does not exist", async () => {
        const response = await POST(
            createRequest({
                employeeIds: ["employee-does-not-exist"],
            })
        );

        const body = await response.json();

        expect(response.status).toBe(404);
        expect(body.error.code).toBe("EMPLOYEE_NOT_FOUND");
    });

    it("handles duplicate employee IDs without deleting twice", async () => {
        const employeeId = org001EmployeeIds[0];

        const response = await POST(
            createRequest({
                employeeIds: [employeeId, employeeId],
            })
        );

        const body = await response.json();

        expect(response.status).toBe(200);
        expect(body.data.deletedCount).toBe(1);
        expect(body.data.deletedIds).toEqual([employeeId]);
    });

    it("sets Cache-Control to no-store", async () => {
        const response = await POST(
            createRequest({
                employeeIds: [org001EmployeeIds[0]],
            })
        );

        expect(
            response.headers.get("Cache-Control")
        ).toBe("no-store");
    });
});
