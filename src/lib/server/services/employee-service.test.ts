
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type {
    CreateEmployeeInput,
    UpdateEmployeeInput,
} from "@/types/employee";

import { getDatabase } from "@/lib/server/mock-db/database";

import {
    bulkDeleteEmployees,
    createEmployee,
    deleteEmployee,
    getEmployeeById,
    listEmployees,
    updateEmployee,
} from "@/lib/server/services/employee-service";

// Use the actual seeded users from the mock database.
const getUser = (
    role: "SUPER_ADMIN" | "ORG_ADMIN" | "VIEWER",
    organizationId?: string
) => {
    const user = getDatabase().users.find(
        (item) =>
            item.role === role &&
            (role === "SUPER_ADMIN" ||
                item.organizationId === organizationId)
    );

    if (!user) {
        throw new Error(
            `Seeded user not found: ${role}, ${organizationId ?? "all organizations"}`
        );
    }

    return user;
};

const superAdmin = () => getUser("SUPER_ADMIN");
const orgAdmin = () => getUser("ORG_ADMIN", "org_001");
const viewer = () => getUser("VIEWER", "org_001");

const validEmployeeInput = (
    index = 1,
    overrides: Partial<CreateEmployeeInput> = {}
): CreateEmployeeInput => ({
    firstName: `Test${index}`,
    lastName: "Employee",
    email: `employee.test.${index}@example.com`,
    department: "Engineering",
    designation: "Software Engineer",
    role: "VIEWER",
    status: "ACTIVE",
    joiningDate: "2026-01-15",
    ...overrides,
});

describe("Employee Service", () => {
    let employeesSnapshot: ReturnType<
        typeof getDatabase
    >["employees"];

    let organizationsSnapshot: ReturnType<
        typeof getDatabase
    >["organizations"];

    beforeEach(() => {
        const database = getDatabase();

        // Preserve the original seeded database before each test.
        employeesSnapshot = [...database.employees];

        organizationsSnapshot = database.organizations.map(
            (organization) => ({ ...organization })
        );
    });

    afterEach(() => {
        const database = getDatabase();

        // Restore employees and organization counts after each test.
        database.employees = [...employeesSnapshot];
        database.organizations = [...organizationsSnapshot];
    });

    describe("listEmployees", () => {
        it("should return only employees belonging to the Org Admin's organization", () => {
            const result = listEmployees(orgAdmin(), {
                page: 1,
                limit: 20,
            });

            expect(result.data.length).toBe(20);
            expect(result.data.every(
                (employee) =>
                    employee.organizationId === "org_001"
            )).toBe(true);

            expect(result.pagination.total).toBe(5000);
        });

        it("should allow Super Admin to view employees across organizations", () => {
            const result = listEmployees(superAdmin(), {
                page: 1,
                limit: 20,
            });

            expect(result.pagination.total).toBe(10000);

            const organizationIds = new Set(
                result.data.map(
                    (employee) => employee.organizationId
                )
            );

            expect(organizationIds.size).toBeGreaterThan(0);
        });

        it("should allow Super Admin to filter employees by organization", () => {
            const result = listEmployees(superAdmin(), {
                organizationId: "org_002",
                page: 1,
                limit: 10,
            });

            expect(result.pagination.total).toBe(5000);

            expect(result.data.every(
                (employee) =>
                    employee.organizationId === "org_002"
            )).toBe(true);
        });

        it("should prevent Org Admin from accessing another organization's employees", () => {
            expect(() =>
                listEmployees(orgAdmin(), {
                    organizationId: "org_002",
                })
            ).toThrow();
        });

        it("should allow Viewer to read employees in their organization", () => {
            const result = listEmployees(viewer(), {
                page: 1,
                limit: 10,
            });

            expect(result.data).toHaveLength(10);
            expect(result.data.every(
                (employee) =>
                    employee.organizationId === "org_001"
            )).toBe(true);
        });

        it("should search employees using their email address", () => {
            const database = getDatabase();
            const employee = database.employees.find(
                (item) => item.organizationId === "org_001"
            )!;

            const result = listEmployees(orgAdmin(), {
                search: employee.email,
                page: 1,
                limit: 10,
            });

            expect(result.pagination.total).toBe(1);
            expect(result.data[0].id).toBe(employee.id);
        });

        it("should filter employees by department, role and status", () => {
            const employee = getDatabase().employees.find(
                (item) => item.organizationId === "org_001"
            )!;

            const result = listEmployees(orgAdmin(), {
                department: employee.department,
                role: employee.role,
                status: employee.status,
                page: 1,
                limit: 100,
            });

            expect(result.data.length).toBeGreaterThan(0);

            expect(result.data.every(
                (item) =>
                    item.department === employee.department &&
                    item.role === employee.role &&
                    item.status === employee.status
            )).toBe(true);
        });

        it("should return correct pagination information", () => {
            const firstPage = listEmployees(orgAdmin(), {
                page: 1,
                limit: 5,
            });

            const secondPage = listEmployees(orgAdmin(), {
                page: 2,
                limit: 5,
            });

            expect(firstPage.pagination.page).toBe(1);
            expect(secondPage.pagination.page).toBe(2);
            expect(firstPage.pagination.total).toBe(5000);
            expect(firstPage.data).toHaveLength(5);
            expect(secondPage.data).toHaveLength(5);

            expect(
                firstPage.data.some(
                    (first) =>
                        secondPage.data.some(
                            (second) => second.id === first.id
                        )
                )
            ).toBe(false);
        });
    });

    describe("getEmployeeById", () => {
        it("should return an employee from the user's organization", () => {
            const employee = getDatabase().employees.find(
                (item) => item.organizationId === "org_001"
            )!;

            const result = getEmployeeById(
                orgAdmin(),
                employee.id
            );

            expect(result.id).toBe(employee.id);
        });

        it("should prevent access to an employee from another organization", () => {
            const employee = getDatabase().employees.find(
                (item) => item.organizationId === "org_002"
            )!;

            expect(() =>
                getEmployeeById(orgAdmin(), employee.id)
            ).toThrow();
        });

        it("should return an error when the employee does not exist", () => {
            expect(() =>
                getEmployeeById(orgAdmin(), "unknown_employee")
            ).toThrowError(
                expect.objectContaining({
                    code: "EMPLOYEE_NOT_FOUND",
                })
            );
        });
    });

    describe("createEmployee", () => {
        it("should create an employee and normalize the input values", () => {
            const database = getDatabase();

            const organization = database.organizations.find(
                (item) => item.id === "org_001"
            )!;

            const initialCount = organization.employeeCount;

            const employee = createEmployee(
                orgAdmin(),
                validEmployeeInput(1, {
                    firstName: "  New Employee  ",
                    email: "  NEW.EMPLOYEE@EXAMPLE.COM  ",
                })
            );

            expect(employee.firstName).toBe("New Employee");
            expect(employee.email).toBe(
                "new.employee@example.com"
            );
            expect(employee.organizationId).toBe("org_001");
            expect(employee.version).toBe(1);

            expect(organization.employeeCount).toBe(
                initialCount + 1
            );

            expect(
                database.employees.some(
                    (item) => item.id === employee.id
                )
            ).toBe(true);
        });

        it("should allow Super Admin to create an employee in a selected organization", () => {
            const employee = createEmployee(
                superAdmin(),
                validEmployeeInput(2, {
                    organizationId: "org_002",
                })
            );

            expect(employee.organizationId).toBe("org_002");
        });

        it("should require an organization when Super Admin creates an employee", () => {
            expect(() =>
                createEmployee(
                    superAdmin(),
                    validEmployeeInput(3)
                )
            ).toThrowError(
                expect.objectContaining({
                    code: "ORGANIZATION_ID_REQUIRED",
                })
            );
        });

        it("should prevent Org Admin from creating an employee in another organization", () => {
            expect(() =>
                createEmployee(
                    orgAdmin(),
                    validEmployeeInput(4, {
                        organizationId: "org_002",
                    })
                )
            ).toThrow();
        });

        it("should reject duplicate email addresses", () => {
            const existingEmployee =
                getDatabase().employees.find(
                    (item) => item.organizationId === "org_001"
                )!;

            expect(() =>
                createEmployee(
                    orgAdmin(),
                    validEmployeeInput(5, {
                        email: existingEmployee.email,
                    })
                )
            ).toThrowError(
                expect.objectContaining({
                    code: "DUPLICATE_EMAIL",
                })
            );
        });

        it("should prevent Viewer from creating employees", () => {
            expect(() =>
                createEmployee(
                    viewer(),
                    validEmployeeInput(6)
                )
            ).toThrow();
        });
    });

    describe("updateEmployee", () => {
        it("should update an employee and increment its version", () => {
            const employee = getDatabase().employees.find(
                (item) => item.organizationId === "org_001"
            )!;

            const originalVersion = employee.version;

            const input: UpdateEmployeeInput = {
                expectedVersion: originalVersion,
                firstName: "  Updated Name  ",
                email: " UPDATED.EMPLOYEE@EXAMPLE.COM ",
            };

            const updated = updateEmployee(
                orgAdmin(),
                employee.id,
                input
            );

            expect(updated.firstName).toBe("Updated Name");
            expect(updated.email).toBe(
                "updated.employee@example.com"
            );
            expect(updated.version).toBe(originalVersion + 1);
        });

        it("should reject updates using an outdated employee version", () => {
            const employee = getDatabase().employees.find(
                (item) => item.organizationId === "org_001"
            )!;

            const input: UpdateEmployeeInput = {
                expectedVersion: employee.version + 1,
                firstName: "Stale Update",
            };

            expect(() =>
                updateEmployee(orgAdmin(), employee.id, input)
            ).toThrowError(
                expect.objectContaining({
                    code: "VERSION_CONFLICT",
                })
            );
        });

        it("should reject duplicate email addresses during an update", () => {
            const employees = getDatabase().employees.filter(
                (item) => item.organizationId === "org_001"
            );

            const employeeToUpdate = employees[0];
            const anotherEmployee = employees[1];

            const input: UpdateEmployeeInput = {
                expectedVersion: employeeToUpdate.version,
                email: anotherEmployee.email,
            };

            expect(() =>
                updateEmployee(
                    orgAdmin(),
                    employeeToUpdate.id,
                    input
                )
            ).toThrowError(
                expect.objectContaining({
                    code: "DUPLICATE_EMAIL",
                })
            );
        });

        it("should prevent Viewer from updating employees", () => {
            const employee = getDatabase().employees.find(
                (item) => item.organizationId === "org_001"
            )!;

            expect(() =>
                updateEmployee(viewer(), employee.id, {
                    expectedVersion: employee.version,
                    firstName: "Unauthorized Update",
                })
            ).toThrow();
        });
    });

    describe("deleteEmployee", () => {
        it("should delete an employee and update the organization count", () => {
            const database = getDatabase();

            const employee = database.employees.find(
                (item) => item.organizationId === "org_001"
            )!;

            const organization = database.organizations.find(
                (item) => item.id === "org_001"
            )!;

            const initialCount = organization.employeeCount;

            const deleted = deleteEmployee(
                orgAdmin(),
                employee.id
            );

            expect(deleted.id).toBe(employee.id);

            expect(
                database.employees.some(
                    (item) => item.id === employee.id
                )
            ).toBe(false);

            expect(organization.employeeCount).toBe(
                initialCount - 1
            );
        });

        it("should prevent Viewer from deleting employees", () => {
            const employee = getDatabase().employees.find(
                (item) => item.organizationId === "org_001"
            )!;

            expect(() =>
                deleteEmployee(viewer(), employee.id)
            ).toThrow();
        });
    });

    describe("bulkDeleteEmployees", () => {
        it("should delete selected employees and remove duplicate IDs from the selection", () => {
            const database = getDatabase();

            const employees = database.employees
                .filter(
                    (item) => item.organizationId === "org_001"
                )
                .slice(0, 2);

            const organization = database.organizations.find(
                (item) => item.id === "org_001"
            )!;

            const initialCount = organization.employeeCount;

            const result = bulkDeleteEmployees(
                orgAdmin(),
                [
                    employees[0].id,
                    employees[1].id,
                    employees[0].id,
                ]
            );

            expect(result.deletedCount).toBe(2);
            expect(result.deletedIds).toHaveLength(2);

            expect(organization.employeeCount).toBe(
                initialCount - 2
            );

            expect(
                database.employees.some(
                    (item) =>
                        employees.some(
                            (deleted) => deleted.id === item.id
                        )
                )
            ).toBe(false);
        });

        it("should not partially delete employees when selection includes another organization's employee", () => {
            const database = getDatabase();

            const ownEmployee = database.employees.find(
                (item) => item.organizationId === "org_001"
            )!;

            const otherEmployee = database.employees.find(
                (item) => item.organizationId === "org_002"
            )!;

            const initialCount = database.employees.length;

            expect(() =>
                bulkDeleteEmployees(orgAdmin(), [
                    ownEmployee.id,
                    otherEmployee.id,
                ])
            ).toThrow();

            expect(database.employees).toHaveLength(initialCount);

            expect(
                database.employees.some(
                    (item) => item.id === ownEmployee.id
                )
            ).toBe(true);

            expect(
                database.employees.some(
                    (item) => item.id === otherEmployee.id
                )
            ).toBe(true);
        });

        it("should reject selections containing more than 100 employees", () => {
            const employeeIds = getDatabase().employees
                .filter(
                    (item) => item.organizationId === "org_001"
                )
                .slice(0, 101)
                .map((item) => item.id);

            expect(() =>
                bulkDeleteEmployees(orgAdmin(), employeeIds)
            ).toThrowError(
                expect.objectContaining({
                    code: "INVALID_EMPLOYEE_SELECTION",
                })
            );
        });

        it("should prevent Viewer from bulk deleting employees", () => {
            const employee = getDatabase().employees.find(
                (item) => item.organizationId === "org_001"
            )!;

            expect(() =>
                bulkDeleteEmployees(viewer(), [employee.id])
            ).toThrow();
        });
    });
});
