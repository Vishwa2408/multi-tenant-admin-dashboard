import "server-only";

import { randomUUID } from "node:crypto";
import type { AuthUser } from "@/types/auth";
import type {
    Employee,
    EmployeeListParams,
    EmployeeListResult,
    EmployeeSortField,
    EmployeeRole,
    EmployeeStatus,
    CreateEmployeeInput,
    UpdateEmployeeInput,
} from "@/types/employee";

import { getDatabase } from "@/lib/server/mock-db/database";
import {
    AuthorizationError,
    getOrganizationScope,
    requireAuthentication,
    requireRole,
    requireOrganizationAccess,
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

const isValidEmployeeRole = (
    role: unknown
): role is EmployeeRole => {
    return role === "ORG_ADMIN" || role === "VIEWER";
};

const isValidEmployeeStatus = (
    status: unknown
): status is EmployeeStatus => {
    return (
        status === "ACTIVE" ||
        status === "INACTIVE" ||
        status === "ON_LEAVE"
    );
};

const isValidDateOnly = (date: string): boolean => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsedDate = new Date(`${date}T00:00:00.000Z`);

    return (
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date
    );
};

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
    // 1. Verify authentication and permissions.
    const authenticatedUser = requireRole(user, [
        "SUPER_ADMIN",
        "ORG_ADMIN",
    ]);

    const database = getDatabase();

    // 2. Determine the organization.
    let organizationId: string;

    if (authenticatedUser.role === "SUPER_ADMIN") {
        if (!input.organizationId?.trim()) {
            throw new EmployeeServiceError(
                "Please select an organization.",
                400,
                "ORGANIZATION_ID_REQUIRED"
            );
        }

        organizationId = input.organizationId.trim();
    } else {
        if (!authenticatedUser.organizationId) {
            throw new EmployeeServiceError(
                "Your account is not assigned to an organization.",
                403,
                "ORGANIZATION_NOT_ASSIGNED"
            );
        }

        organizationId = authenticatedUser.organizationId;

        // Reject attempts to create employees in another organization.
        if (
            input.organizationId &&
            input.organizationId !== organizationId
        ) {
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

    // 4. Normalize input values.
    const firstName = input.firstName?.trim();
    const lastName = input.lastName?.trim();
    const email = input.email?.trim().toLowerCase();
    const department = input.department?.trim();
    const designation = input.designation?.trim();

    // 5. Validate required fields.
    if (
        !firstName ||
        !lastName ||
        !email ||
        !department ||
        !designation ||
        !input.joiningDate?.trim()
    ) {
        throw new EmployeeServiceError(
            "Please provide all required employee fields.",
            400,
            "REQUIRED_FIELDS_MISSING"
        );
    }

    // 6. Validate email format.
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new EmployeeServiceError(
            "Please provide a valid email address.",
            400,
            "INVALID_EMAIL"
        );
    }

    // 7. Validate employee access role.
    if (
        input.role !== "ORG_ADMIN" &&
        input.role !== "VIEWER"
    ) {
        throw new EmployeeServiceError(
            "Invalid employee role.",
            400,
            "INVALID_EMPLOYEE_ROLE"
        );
    }

    // 8. Validate employee status.
    if (
        input.status !== "ACTIVE" &&
        input.status !== "INACTIVE" &&
        input.status !== "ON_LEAVE"
    ) {
        throw new EmployeeServiceError(
            "Invalid employee status.",
            400,
            "INVALID_EMPLOYEE_STATUS"
        );
    }

    // 9. Validate joining date.
    const joiningDate = new Date(input.joiningDate);

    if (
        Number.isNaN(joiningDate.getTime()) ||
        joiningDate.toISOString().slice(0, 10) !== input.joiningDate
    ) {
        throw new EmployeeServiceError(
            "Please provide a valid joining date.",
            400,
            "INVALID_JOINING_DATE"
        );
    }

    // 10. Check for duplicate email addresses.
    const duplicateEmail = database.employees.some(
        (employee) =>
            employee.email.toLowerCase() === email
    );

    if (duplicateEmail) {
        throw new EmployeeServiceError(
            "An employee with this email already exists.",
            409,
            "DUPLICATE_EMAIL"
        );
    }

    // 11. Create the employee record.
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

    // 12. Save the employee.
    database.employees.push(employee);

    // 13. Update organization employee count.
    organization.employeeCount += 1;
    organization.updatedAt = now;

    return employee;
};


export const updateEmployee = (
    user: AuthUser | null,
    employeeId: string,
    input: UpdateEmployeeInput
): Employee => {
    // 1. Verify authentication and permissions.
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

    // 6. Allow only supported editable fields.
    const allowedFields = [
        "firstName",
        "lastName",
        "email",
        "department",
        "designation",
        "role",
        "status",
        "joiningDate",
    ] as const;

    const inputFields = Object.keys(input).filter(
        (key) => key !== "expectedVersion"
    );

    const hasInvalidField = inputFields.some(
        (key) => !allowedFields.includes(
            key as (typeof allowedFields)[number]
        )
    );

    if (hasInvalidField) {
        throw new EmployeeServiceError(
            "One or more fields cannot be updated.",
            400,
            "INVALID_UPDATE_FIELD"
        );
    }

    // 7. Extract editable fields.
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

    // 8. Prevent empty updates.
    if (Object.keys(normalizedUpdates).length === 0) {
        throw new EmployeeServiceError(
            "At least one field must be updated.",
            400,
            "EMPTY_UPDATE"
        );
    }

    // 9. Validate text fields.
    const textFields = [
        normalizedUpdates.firstName,
        normalizedUpdates.lastName,
        normalizedUpdates.email,
        normalizedUpdates.department,
        normalizedUpdates.designation,
    ];

    if (
        textFields.some(
            (value) => value !== undefined && !value
        )
    ) {
        throw new EmployeeServiceError(
            "Employee fields cannot be empty.",
            400,
            "INVALID_FIELD_VALUE"
        );
    }

    // 10. Validate email.
    if (
        normalizedUpdates.email !== undefined &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
            normalizedUpdates.email
        )
    ) {
        throw new EmployeeServiceError(
            "Please provide a valid email address.",
            400,
            "INVALID_EMAIL"
        );
    }

    // 11. Validate employee role.
    if (
        normalizedUpdates.role !== undefined &&
        normalizedUpdates.role !== "ORG_ADMIN" &&
        normalizedUpdates.role !== "VIEWER"
    ) {
        throw new EmployeeServiceError(
            "Invalid employee role.",
            400,
            "INVALID_EMPLOYEE_ROLE"
        );
    }

    // 12. Validate employee status.
    if (
        normalizedUpdates.status !== undefined &&
        normalizedUpdates.status !== "ACTIVE" &&
        normalizedUpdates.status !== "INACTIVE" &&
        normalizedUpdates.status !== "ON_LEAVE"
    ) {
        throw new EmployeeServiceError(
            "Invalid employee status.",
            400,
            "INVALID_EMPLOYEE_STATUS"
        );
    }

    // 13. Validate joining date when provided.
    if (normalizedUpdates.joiningDate !== undefined) {
        const joiningDate = new Date(
            normalizedUpdates.joiningDate
        );

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(
                normalizedUpdates.joiningDate
            ) ||
            Number.isNaN(joiningDate.getTime()) ||
            joiningDate.toISOString().slice(0, 10) !==
            normalizedUpdates.joiningDate
        ) {
            throw new EmployeeServiceError(
                "Please provide a valid joining date.",
                400,
                "INVALID_JOINING_DATE"
            );
        }
    }

    // 14. Check email uniqueness.
    if (normalizedUpdates.email !== undefined) {
        const duplicateEmail = database.employees.some(
            (employee) =>
                employee.id !== employeeId &&
                employee.email.toLowerCase() ===
                normalizedUpdates.email
        );

        if (duplicateEmail) {
            throw new EmployeeServiceError(
                "An employee with this email already exists.",
                409,
                "DUPLICATE_EMAIL"
            );
        }
    }

    // 15. Apply the update and increment the version.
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
    // 1. Verify authentication and permissions.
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

    // 5. Delete the employee.
    database.employees.splice(employeeIndex, 1);

    // 6. Update organization employee count.
    organization.employeeCount = Math.max(
        0,
        organization.employeeCount - 1
    );

    organization.updatedAt = new Date().toISOString();

    // 7. Return the deleted employee.
    return employee;
};
;

export const bulkDeleteEmployees = (
    user: AuthUser | null,
    employeeIds: string[]
) => {
    // 1. Verify authentication and permissions.
    const authenticatedUser = requireRole(user, [
        "SUPER_ADMIN",
        "ORG_ADMIN",
    ]);

    // 2. Validate selected employee IDs.
    if (!Array.isArray(employeeIds)) {
        throw new EmployeeServiceError(
            "Invalid employee selection.",
            400,
            "INVALID_EMPLOYEE_SELECTION"
        );
    }

    const uniqueIds = [...new Set(employeeIds)];

    if (
        uniqueIds.length === 0 ||
        uniqueIds.length > 100 ||
        uniqueIds.some(
            (id) => typeof id !== "string" || !id.trim()
        )
    ) {
        throw new EmployeeServiceError(
            "Select between 1 and 100 valid employees.",
            400,
            "INVALID_EMPLOYEE_SELECTION"
        );
    }

    const database = getDatabase();

    // 3. Find and validate every employee before deleting.
    const employeesToDelete = uniqueIds.map((employeeId) => {
        const employee = database.employees.find(
            (item) => item.id === employeeId
        );

        if (!employee) {
            throw new EmployeeServiceError(
                "One or more selected employees could not be found.",
                404,
                "EMPLOYEE_NOT_FOUND"
            );
        }

        // Verify access to each employee's organization.
        requireOrganizationAccess(
            authenticatedUser,
            employee.organizationId
        );

        return employee;
    });

    // 4. Calculate deletion counts by organization.
    const deletedByOrganization = employeesToDelete.reduce<
        Record<string, number>
    >((counts, employee) => {
        counts[employee.organizationId] =
            (counts[employee.organizationId] ?? 0) + 1;

        return counts;
    }, {});

    // 5. Remove all validated employees.
    const employeeIdSet = new Set(uniqueIds);

    database.employees = database.employees.filter(
        (employee) => !employeeIdSet.has(employee.id)
    );

    // 6. Update organization employee counts.
    database.organizations.forEach((organization) => {
        const deletedCount =
            deletedByOrganization[organization.id] ?? 0;

        if (deletedCount > 0) {
            organization.employeeCount = Math.max(
                0,
                organization.employeeCount - deletedCount
            );

            organization.updatedAt = new Date().toISOString();
        }
    });

    // 7. Return deletion summary.
    return {
        deletedCount: employeesToDelete.length,
        deletedIds: uniqueIds,
    };
};


