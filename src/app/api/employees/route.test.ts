// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

import { GET, POST } from "./route";
import { getCurrentSession } from "@/lib/server/auth/session";
import { getDatabase } from "@/lib/server/mock-db/database";

// Mock only authentication. Employee services remain real.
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

const superAdmin = database.users.find(
    (user) => user.role === "SUPER_ADMIN"
)!;

const validEmployee = {
    firstName: "Test",
    lastName: "Employee",
    email: "route.test.employee@example.com",
    department: "Engineering",
    designation: "Software Developer",
    role: "VIEWER",
    status: "ACTIVE",
    joiningDate: "2026-01-15",
};

const createRequest = (url: string) =>
    new NextRequest(`http://localhost${url}`);

const createPostRequest = (body: unknown) =>
    new NextRequest("http://localhost/api/employees", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
    });

describe("Employee API - GET and POST", () => {
    let employeesSnapshot: typeof database.employees;
    let organizationCountsSnapshot: Map<
        string,
        { employeeCount: number; updatedAt: string }
    >;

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

    describe("GET /api/employees", () => {
        it("returns 401 when the user is not authenticated", async () => {
            mockGetCurrentSession.mockResolvedValue(null);

            const response = await GET(
                createRequest("/api/employees")
            );

            const body = await response.json();

            expect(response.status).toBe(401);
            expect(body.success).toBe(false);
            expect(body.error.code).toBe("UNAUTHENTICATED");
        });

        it("returns employees for the authenticated organization", async () => {
            const response = await GET(
                createRequest("/api/employees")
            );

            const body = await response.json();

            expect(response.status).toBe(200);
            expect(body.success).toBe(true);
            expect(body.data.data.length).toBeGreaterThan(0);

            expect(
                body.data.data.every(
                    (employee: { organizationId: string }) =>
                        employee.organizationId === "org_001"
                )
            ).toBe(true);
        });

        it("returns pagination metadata", async () => {
            const response = await GET(
                createRequest("/api/employees?page=2&limit=5")
            );

            const body = await response.json();

            expect(response.status).toBe(200);
            expect(body.data.pagination).toMatchObject({
                page: 2,
                limit: 5,
            });
        });

        it("returns 400 for invalid pagination parameters", async () => {
            const response = await GET(
                createRequest("/api/employees?page=0&limit=10")
            );

            const body = await response.json();

            expect(response.status).toBe(400);
            expect(body.error.code).toBe("INVALID_PAGINATION");
        });

        it("returns 400 when the limit exceeds 100", async () => {
            const response = await GET(
                createRequest("/api/employees?limit=101")
            );

            expect(response.status).toBe(400);
        });

        it("returns 400 for an invalid employee role filter", async () => {
            const response = await GET(
                createRequest("/api/employees?role=SUPER_ADMIN")
            );

            const body = await response.json();

            expect(response.status).toBe(400);
            expect(body.error.code).toBe("INVALID_ROLE");
        });

        it("returns 400 for an invalid status filter", async () => {
            const response = await GET(
                createRequest("/api/employees?status=UNKNOWN")
            );

            const body = await response.json();

            expect(response.status).toBe(400);
            expect(body.error.code).toBe("INVALID_STATUS");
        });

        it("returns 400 for an invalid sort order", async () => {
            const response = await GET(
                createRequest("/api/employees?sortOrder=random")
            );

            const body = await response.json();

            expect(response.status).toBe(400);
            expect(body.error.code).toBe("INVALID_SORT_ORDER");
        });

        it("returns 400 for an invalid sort field", async () => {
            const response = await GET(
                createRequest("/api/employees?sortBy=password")
            );

            const body = await response.json();

            expect(response.status).toBe(400);
            expect(body.error.code).toBe("INVALID_SORT_FIELD");
        });

        it("does not allow an organization admin to view another organization", async () => {
            const response = await GET(
                createRequest(
                    "/api/employees?organizationId=org_002"
                )
            );

            const body = await response.json();

            expect(response.status).toBe(403);
            expect(body.success).toBe(false);
        });

        it("sets Cache-Control to no-store", async () => {
            const response = await GET(
                createRequest("/api/employees")
            );

            expect(
                response.headers.get("Cache-Control")
            ).toBe("no-store");
        });
    });

    describe("POST /api/employees", () => {
        it("returns 401 when the user is not authenticated", async () => {
            mockGetCurrentSession.mockResolvedValue(null);

            const response = await POST(
                createPostRequest(validEmployee)
            );

            const body = await response.json();

            expect(response.status).toBe(401);
            expect(body.error.code).toBe("UNAUTHENTICATED");
        });

        it("creates an employee successfully", async () => {
            const response = await POST(
                createPostRequest(validEmployee)
            );

            const body = await response.json();

            expect(response.status).toBe(201);
            expect(body.success).toBe(true);
            expect(body.message).toBe(
                "Employee created successfully."
            );
            expect(body.data.firstName).toBe("Test");
            expect(body.data.organizationId).toBe("org_001");
        });

        it("returns 400 for invalid employee details", async () => {
            const response = await POST(
                createPostRequest({
                    ...validEmployee,
                    email: "invalid-email",
                })
            );

            const body = await response.json();

            expect(response.status).toBe(400);
            expect(body.success).toBe(false);
            expect(body.error.code).toBe("VALIDATION_ERROR");
        });

        it("returns 400 for malformed JSON", async () => {
            const request = new NextRequest(
                "http://localhost/api/employees",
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

        it("returns 403 when a viewer tries to create an employee", async () => {
            mockGetCurrentSession.mockResolvedValue({
                user: viewer,
            } as never);

            const response = await POST(
                createPostRequest(validEmployee)
            );

            const body = await response.json();

            expect(response.status).toBe(403);
            expect(body.error.code).toBe("FORBIDDEN");
        });

        it("returns 409 when the email already exists", async () => {
            const existingEmployee = database.employees[0];

            const response = await POST(
                createPostRequest({
                    ...validEmployee,
                    email: existingEmployee.email,
                })
            );

            const body = await response.json();

            expect(response.status).toBe(409);
            expect(body.error.code).toBe("DUPLICATE_EMPLOYEE");
        });

        it("allows a Super Admin to create an employee in a selected organization", async () => {
            mockGetCurrentSession.mockResolvedValue({
                user: superAdmin,
            } as never);

            const response = await POST(
                createPostRequest({
                    ...validEmployee,
                    email: "superadmin.route.test@example.com",
                    organizationId: "org_002",
                })
            );

            const body = await response.json();

            expect(response.status).toBe(201);
            expect(body.data.organizationId).toBe("org_002");
        });

        it("returns 400 when a Super Admin does not select an organization", async () => {
            mockGetCurrentSession.mockResolvedValue({
                user: superAdmin,
            } as never);

            const response = await POST(
                createPostRequest(validEmployee)
            );

            const body = await response.json();

            expect(response.status).toBe(400);
            expect(body.success).toBe(false);
        });

        it("sets Cache-Control to no-store after creation", async () => {
            const response = await POST(
                createPostRequest({
                    ...validEmployee,
                    email: "cache.test.employee@example.com",
                })
            );

            expect(
                response.headers.get("Cache-Control")
            ).toBe("no-store");
        });
    });
});
