import "server-only";

import { randomUUID } from "node:crypto";
import type { AuthUser } from "@/types/auth";
import type {
    Employee,
    EmployeeListParams,
    EmployeeListResult,
    EmployeeSortField,
    CreateEmployeeInput,
    UpdateEmployeeInput,
} from "@/types/employee";

import { getDatabase } from "@/lib/server/mock-db/database";
import {
    getOrganizationScope,
    requireAuthentication,
    requireOrganizationAccess,
    requireRole,
} from "@/lib/permissions/authorization";

export class EmployeeServiceError extends Error {
    statusCode: number;
    code: string;

    constructor(message: string, statusCode: number, code: string) {
        super(message);
        this.name = "EmployeeServiceError";
        this.statusCode = statusCode;
        this.code = code;
    }
}

const allowedSortFields: EmployeeSortField[] = [
    "firstName",
    "lastName",
    "email",
    "department",
    "designation",
    "role",
    "status",
    "joiningDate",
    "createdAt",
];

export const listEmployees = (
    user: AuthUser | null,
    params: EmployeeListParams = {}
): EmployeeListResult => {
    // 1. Ensure the user is authenticated.
    const authenticatedUser = requireAuthentication(user);

    const database = getDatabase();

    // 2. Determine which organization the user can access.
    let organizationScope = getOrganizationScope(authenticatedUser);

    if (authenticatedUser.role !== "SUPER_ADMIN") {
        if (!organizationScope) {
            throw new EmployeeServiceError(
                "Your account is not assigned to an organization.",
                403,
                "ORGANIZATION_NOT_ASSIGNED"
            );
        }

        // Reject attempts to access another organization's records.
        if (params.organizationId) {
            requireOrganizationAccess(
                authenticatedUser,
                params.organizationId
            );
        }
    } else if (params.organizationId) {
        // Super Admin can select any existing organization.
        const organizationExists = database.organizations.some(
            (organization) => organization.id === params.organizationId
        );

        if (!organizationExists) {
            throw new EmployeeServiceError(
                "Organization not found.",
                404,
                "ORGANIZATION_NOT_FOUND"
            );
        }

        organizationScope = params.organizationId;
    }

    // 3. Normalize pagination values.
    const page = Math.max(
        1,
        Math.floor(Number(params.page) || 1)
    );

    const limit = Math.min(
        100,
        Math.max(1, Math.floor(Number(params.limit) || 10))
    );

    // 4. Validate sorting fields.
    const sortBy = allowedSortFields.includes(
        params.sortBy as EmployeeSortField
    )
        ? params.sortBy as EmployeeSortField
        : "createdAt";

    const sortOrder = params.sortOrder === "asc" ? 1 : -1;

    // 5. Start with the authorized employee records.
    let filteredEmployees = database.employees.filter(
        (employee) =>
            organizationScope === null ||
            employee.organizationId === organizationScope
    );

    // 6. Apply search.
    const search = params.search?.trim().toLowerCase();

    if (search) {
        filteredEmployees = filteredEmployees.filter((employee) => {
            const searchableText = [
                employee.firstName,
                employee.lastName,
                employee.email,
                employee.department,
                employee.designation,
            ]
                .join(" ")
                .toLowerCase();

            return searchableText.includes(search);
        });
    }

    // 7. Apply department, role and status filters.
    if (params.department) {
        filteredEmployees = filteredEmployees.filter(
            (employee) =>
                employee.department.toLowerCase() ===
                params.department!.trim().toLowerCase()
        );
    }

    if (params.role) {
        filteredEmployees = filteredEmployees.filter(
            (employee) => employee.role === params.role
        );
    }

    if (params.status) {
        filteredEmployees = filteredEmployees.filter(
            (employee) => employee.status === params.status
        );
    }

    // 8. Sort without mutating the original database array.
    filteredEmployees = [...filteredEmployees].sort((a, b) => {
        const firstValue = String(a[sortBy] ?? "");
        const secondValue = String(b[sortBy] ?? "");

        return (
            firstValue.localeCompare(secondValue, undefined, {
                numeric: true,
                sensitivity: "base",
            }) * sortOrder
        );
    });

    // 9. Calculate pagination.
    const total = filteredEmployees.length;
    const totalPages = Math.ceil(total / limit);
    const currentPage = totalPages === 0
        ? 1
        : Math.min(page, totalPages);

    const startIndex = (currentPage - 1) * limit;

    const data = filteredEmployees.slice(
        startIndex,
        startIndex + limit
    );

    // 10. Return records and pagination metadata.
    return {
        data,
        pagination: {
            page: currentPage,
            limit,
            total,
            totalPages,
        },
    };
};


export const getEmployeeById = (
    user: AuthUser | null,
    employeeId: string
): Employee => {
    // 1. Verify authentication.
    const authenticatedUser = requireAuthentication(user);

    if (!employeeId?.trim()) {
        throw new EmployeeServiceError(
            "Employee ID is required.",
            400,
            "EMPLOYEE_ID_REQUIRED"
        );
    }

    const database = getDatabase();

    // 2. Find the employee.
    const employee = database.employees.find(
        (record) => record.id === employeeId
    );

    if (!employee) {
        throw new EmployeeServiceError(
            "Employee not found.",
            404,
            "EMPLOYEE_NOT_FOUND"
        );
    }

    // 3. Verify organization access.
    requireOrganizationAccess(
        authenticatedUser,
        employee.organizationId
    );

    // 4. Return the authorized employee.
    return employee;
};


export const createEmployee = (
    user: AuthUser | null,
    input: CreateEmployeeInput
): Employee => {
    // 1. Verify the user's role.
    const authenticatedUser = requireRole(user, [
        "SUPER_ADMIN",
        "ORG_ADMIN",
    ]);

    const database = getDatabase();

    // 2. Determine the organization.
    let organizationId: string;

    if (authenticatedUser.role === "SUPER_ADMIN") {
        if (!input.organizationId) {
            throw new EmployeeServiceError(
                "Organization ID is required.",
                400,
                "ORGANIZATION_ID_REQUIRED"
            );
        }

        organizationId = input.organizationId;
    } else {
        if (!authenticatedUser.organizationId) {
            throw new EmployeeServiceError(
                "Your account is not assigned to an organization.",
                403,
                "ORGANIZATION_NOT_ASSIGNED"
            );
        }

        organizationId = authenticatedUser.organizationId;

        if (input.organizationId) {
            requireOrganizationAccess(
                authenticatedUser,
                input.organizationId
            );
        }
    }

    // 3. Verify that the organization exists.
    const organization = database.organizations.find(
        (item) => item.id === organizationId
    );

    if (!organization) {
        throw new EmployeeServiceError(
            "Organization not found.",
            404,
            "ORGANIZATION_NOT_FOUND"
        );
    }

    // 4. Normalize and validate input.
    const firstName = input.firstName?.trim();
    const lastName = input.lastName?.trim();
    const email = input.email?.trim().toLowerCase();
    const department = input.department?.trim();
    const designation = input.designation?.trim();

    if (
        !firstName ||
        !lastName ||
        !email ||
        !department ||
        !designation ||
        !input.joiningDate
    ) {
        throw new EmployeeServiceError(
            "Please provide all required employee fields.",
            400,
            "REQUIRED_FIELDS_MISSING"
        );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new EmployeeServiceError(
            "Please provide a valid email address.",
            400,
            "INVALID_EMAIL"
        );
    }

    // 5. Check for duplicate email addresses.
    const duplicateEmail = database.employees.some(
        (employee) => employee.email.toLowerCase() === email
    );

    if (duplicateEmail) {
        throw new EmployeeServiceError(
            "An employee with this email already exists.",
            409,
            "DUPLICATE_EMAIL"
        );
    }

    // 6. Create the employee record.
    const now = new Date().toISOString();

    const employee: Employee = {
        id: `emp_${randomUUID()}`,
        organizationId,
        firstName,
        lastName,
        email,
        department,
        designation,
        role: input.role,
        status: input.status,
        joiningDate: input.joiningDate,
        createdAt: now,
        updatedAt: now,
        version: 1,
    };

    // 7. Save the employee.
    database.employees.push(employee);

    // 8. Update the organization's employee count.
    organization.employeeCount += 1;
    organization.updatedAt = now;

    return employee;
};


export const updateEmployee = (
    user: AuthUser | null,
    employeeId: string,
    input: UpdateEmployeeInput
): Employee => {
    // 1. Check authentication and permissions.
    const authenticatedUser = requireRole(user, [
        "SUPER_ADMIN",
        "ORG_ADMIN",
    ]);

    const database = getDatabase();

    // 2. Find the employee.
    const employeeIndex = database.employees.findIndex(
        (employee) => employee.id === employeeId
    );

    if (employeeIndex === -1) {
        throw new EmployeeServiceError(
            "Employee not found.",
            404,
            "EMPLOYEE_NOT_FOUND"
        );
    }

    const existingEmployee = database.employees[employeeIndex];

    // 3. Verify organization access.
    requireOrganizationAccess(
        authenticatedUser,
        existingEmployee.organizationId
    );

    // 4. Validate the expected version.
    if (
        !Number.isInteger(input.expectedVersion) ||
        input.expectedVersion < 1
    ) {
        throw new EmployeeServiceError(
            "A valid employee version is required.",
            400,
            "INVALID_VERSION"
        );
    }

    // 5. Check for concurrent modifications.
    if (existingEmployee.version !== input.expectedVersion) {
        throw new EmployeeServiceError(
            "This employee was modified by someone else. Please refresh and try again.",
            409,
            "VERSION_CONFLICT"
        );
    }

    // 6. Extract editable fields.
    const {
        expectedVersion,
        ...updates
    } = input;

    const normalizedUpdates = {
        ...updates,
        ...(updates.firstName !== undefined && {
            firstName: updates.firstName.trim(),
        }),
        ...(updates.lastName !== undefined && {
            lastName: updates.lastName.trim(),
        }),
        ...(updates.email !== undefined && {
            email: updates.email.trim().toLowerCase(),
        }),
        ...(updates.department !== undefined && {
            department: updates.department.trim(),
        }),
        ...(updates.designation !== undefined && {
            designation: updates.designation.trim(),
        }),
    };

    // 7. Prevent empty or invalid updates.
    if (Object.keys(normalizedUpdates).length === 0) {
        throw new EmployeeServiceError(
            "At least one field must be updated.",
            400,
            "EMPTY_UPDATE"
        );
    }

    const textFields = [
        normalizedUpdates.firstName,
        normalizedUpdates.lastName,
        normalizedUpdates.email,
        normalizedUpdates.department,
        normalizedUpdates.designation,
    ];

    if (textFields.some((value) => value !== undefined && !value)) {
        throw new EmployeeServiceError(
            "Employee fields cannot be empty.",
            400,
            "INVALID_FIELD_VALUE"
        );
    }

    if (
        normalizedUpdates.email !== undefined &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedUpdates.email)
    ) {
        throw new EmployeeServiceError(
            "Please provide a valid email address.",
            400,
            "INVALID_EMAIL"
        );
    }

    // 8. Check email uniqueness, excluding this employee.
    if (normalizedUpdates.email) {
        const duplicateEmail = database.employees.some(
            (employee) =>
                employee.id !== employeeId &&
                employee.email.toLowerCase() === normalizedUpdates.email
        );

        if (duplicateEmail) {
            throw new EmployeeServiceError(
                "An employee with this email already exists.",
                409,
                "DUPLICATE_EMAIL"
            );
        }
    }

    // 9. Apply the update and increment the version.
    const updatedEmployee: Employee = {
        ...existingEmployee,
        ...normalizedUpdates,
        version: existingEmployee.version + 1,
        updatedAt: new Date().toISOString(),
    };

    database.employees[employeeIndex] = updatedEmployee;

    return updatedEmployee;
};


export const deleteEmployee = (
    user: AuthUser | null,
    employeeId: string
): Employee => {
    // 1. Check authentication and permissions.
    const authenticatedUser = requireRole(user, [
        "SUPER_ADMIN",
        "ORG_ADMIN",
    ]);

    if (!employeeId?.trim()) {
        throw new EmployeeServiceError(
            "Employee ID is required.",
            400,
            "EMPLOYEE_ID_REQUIRED"
        );
    }

    const database = getDatabase();

    // 2. Find the employee.
    const employeeIndex = database.employees.findIndex(
        (employee) => employee.id === employeeId
    );

    if (employeeIndex === -1) {
        throw new EmployeeServiceError(
            "Employee not found.",
            404,
            "EMPLOYEE_NOT_FOUND"
        );
    }

    const employee = database.employees[employeeIndex];

    // 3. Verify organization access.
    requireOrganizationAccess(
        authenticatedUser,
        employee.organizationId
    );

    // 4. Find the associated organization.
    const organization = database.organizations.find(
        (item) => item.id === employee.organizationId
    );

    if (!organization) {
        throw new EmployeeServiceError(
            "Associated organization not found.",
            404,
            "ORGANIZATION_NOT_FOUND"
        );
    }

    // 5. Remove the employee.
    database.employees.splice(employeeIndex, 1);

    // 6. Update organization employee count.
    organization.employeeCount = Math.max(
        0,
        organization.employeeCount - 1
    );

    organization.updatedAt = new Date().toISOString();

    // 7. Return the deleted record.
    return employee;
};

