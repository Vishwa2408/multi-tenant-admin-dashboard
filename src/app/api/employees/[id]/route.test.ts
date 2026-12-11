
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

import { GET, PATCH, DELETE } from "./route";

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

const createContext = (id: string) => ({
    params: Promise.resolve({ id }),
});

const createRequest = () =>
    new NextRequest("http://localhost/api/employees/test-id");

const createPatchRequest = (body: unknown) =>
    new NextRequest("http://localhost/api/employees/test-id", {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
    });

describe("Employee API - [id] routes", () => {
    let employeesSnapshot: typeof database.employees;
    let organizationCountsSnapshot: Map<
        string,
        {
            employeeCount: number;
            updatedAt: string;
        }
    >;

    let org001EmployeeId: string;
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

        org001EmployeeId = database.employees.find(
            (employee) => employee.organizationId === "org_001"
        )!.id;

        org002EmployeeId = database.employees.find(
            (employee) => employee.organizationId === "org_002"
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
                organization.employeeCount = snapshot.employeeCount;
                organization.updatedAt = snapshot.updatedAt;
            }
        });

        vi.clearAllMocks();
    });

    describe("GET /api/employees/[id]", () => {
        it("returns 401 when the user is unauthenticated", async () => {
            mockGetCurrentSession.mockResolvedValue(null);

            const response = await GET(
                createRequest(),
                createContext(org001EmployeeId)
            );

            const body = await response.json();

            expect(response.status).toBe(401);
            expect(body.error.code).toBe("UNAUTHENTICATED");
        });

        it("returns an employee successfully", async () => {
            const response = await GET(
                createRequest(),
                createContext(org001EmployeeId)
            );

            const body = await response.json();

            expect(response.status).toBe(200);
            expect(body.success).toBe(true);
            expect(body.data.id).toBe(org001EmployeeId);
            expect(body.data.organizationId).toBe("org_001");
        });

        it("returns 403 when accessing another organization's employee", async () => {
            const response = await GET(
                createRequest(),
                createContext(org002EmployeeId)
            );

            const body = await response.json();

            expect(response.status).toBe(403);
            expect(body.error.code).toBe("FORBIDDEN");
        });

        it("returns 404 when the employee does not exist", async () => {
            const response = await GET(
                createRequest(),
                createContext("employee-does-not-exist")
            );

            const body = await response.json();

            expect(response.status).toBe(404);
            expect(body.error.code).toBe("EMPLOYEE_NOT_FOUND");
        });

        it("sets Cache-Control to no-store", async () => {
            const response = await GET(
                createRequest(),
                createContext(org001EmployeeId)
            );

            expect(
                response.headers.get("Cache-Control")
            ).toBe("no-store");
        });
    });

    describe("PATCH /api/employees/[id]", () => {
        it("returns 401 when the user is unauthenticated", async () => {
            mockGetCurrentSession.mockResolvedValue(null);

            const response = await PATCH(
                createPatchRequest({
                    expectedVersion: 1,
                    firstName: "Updated",
                }),
                createContext(org001EmployeeId)
            );

            expect(response.status).toBe(401);
        });

        it("updates an employee successfully", async () => {
            const employee = database.employees.find(
                (item) => item.id === org001EmployeeId
            )!;

            const response = await PATCH(
                createPatchRequest({
                    expectedVersion: employee.version,
                    firstName: "Updated Name",
                }),
                createContext(org001EmployeeId)
            );

            const body = await response.json();

            expect(response.status).toBe(200);
            expect(body.success).toBe(true);
            expect(body.data.firstName).toBe("Updated Name");
            expect(body.data.version).toBe(employee.version + 1);
            expect(body.message).toBe(
                "Employee updated successfully."
            );
        });

        it("returns 400 for invalid update data", async () => {
            const response = await PATCH(
                createPatchRequest({
                    expectedVersion: 1,
                    email: "invalid-email",
                }),
                createContext(org001EmployeeId)
            );

            const body = await response.json();

            expect(response.status).toBe(400);
            expect(body.error.code).toBe("VALIDATION_ERROR");
        });

        it("returns 400 for malformed JSON", async () => {
            const request = new NextRequest(
                "http://localhost/api/employees/test-id",
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: "{ invalid json",
                }
            );

            const response = await PATCH(
                request,
                createContext(org001EmployeeId)
            );

            const body = await response.json();

            expect(response.status).toBe(400);
            expect(body.error.code).toBe("INVALID_JSON");
        });

        it("returns 409 for a stale employee version", async () => {
            const response = await PATCH(
                createPatchRequest({
                    expectedVersion: 999,
                    firstName: "Conflict Test",
                }),
                createContext(org001EmployeeId)
            );

            const body = await response.json();

            expect(response.status).toBe(409);
            expect(body.error.code).toBe("VERSION_CONFLICT");
        });

        it("returns 403 when a viewer tries to update an employee", async () => {
            mockGetCurrentSession.mockResolvedValue({
                user: viewer,
            } as never);

            const response = await PATCH(
                createPatchRequest({
                    expectedVersion: 1,
                    firstName: "Viewer Update",
                }),
                createContext(org001EmployeeId)
            );

            expect(response.status).toBe(403);
        });

        it("returns 403 when updating another organization's employee", async () => {
            const response = await PATCH(
                createPatchRequest({
                    expectedVersion: 1,
                    firstName: "Cross Tenant Update",
                }),
                createContext(org002EmployeeId)
            );

            expect(response.status).toBe(403);
        });

        it("returns 404 when updating a missing employee", async () => {
            const response = await PATCH(
                createPatchRequest({
                    expectedVersion: 1,
                    firstName: "Missing Employee",
                }),
                createContext("employee-does-not-exist")
            );

            expect(response.status).toBe(404);
        });
    });

    describe("DELETE /api/employees/[id]", () => {
        it("returns 401 when the user is unauthenticated", async () => {
            mockGetCurrentSession.mockResolvedValue(null);

            const response = await DELETE(
                createRequest(),
                createContext(org001EmployeeId)
            );

            expect(response.status).toBe(401);
        });

        it("deletes an employee successfully", async () => {
            const response = await DELETE(
                createRequest(),
                createContext(org001EmployeeId)
            );

            const body = await response.json();

            expect(response.status).toBe(200);
            expect(body.success).toBe(true);
            expect(body.data).toBeNull();
            expect(body.message).toBe(
                "Employee deleted successfully."
            );

            expect(
                database.employees.some(
                    (employee) => employee.id === org001EmployeeId
                )
            ).toBe(false);
        });

        it("returns 403 when a viewer tries to delete an employee", async () => {
            mockGetCurrentSession.mockResolvedValue({
                user: viewer,
            } as never);

            const response = await DELETE(
                createRequest(),
                createContext(org001EmployeeId)
            );

            expect(response.status).toBe(403);
        });

        it("returns 403 when deleting another organization's employee", async () => {
            const response = await DELETE(
                createRequest(),
                createContext(org002EmployeeId)
            );

            expect(response.status).toBe(403);
        });

        it("returns 404 when deleting a missing employee", async () => {
            const response = await DELETE(
                createRequest(),
                createContext("employee-does-not-exist")
            );

            expect(response.status).toBe(404);
        });

        it("sets Cache-Control to no-store after deletion", async () => {
            const response = await DELETE(
                createRequest(),
                createContext(org001EmployeeId)
            );

            expect(
                response.headers.get("Cache-Control")
            ).toBe("no-store");
        });
    });
});
