
import { NextRequest, NextResponse } from "next/server";

import {
    createEmployee,
    listEmployees,
} from "@/lib/server/services/employee-service";

import { getCurrentSession } from "@/lib/server/auth/session";

import { createEmployeeSchema } from "@/features/employees/schemas/employee-schema";

import type {
    EmployeeListParams,
    EmployeeSortField,
    EmployeeStatus,
    EmployeeRole,
} from "@/types/employee";

import type { ApiResponse } from "@/types/api";

// Standard API error response.
const createErrorResponse = (
    message: string,
    code: string,
    status: number,
    details?: unknown
) => {
    const response: ApiResponse<never> = {
        success: false,
        error: {
            code,
            message,
            details,
        },
    };

    return NextResponse.json(response, { status });
};

// Read an error's HTTP status safely.
const getErrorStatus = (error: unknown): number => {
    if (
        typeof error === "object" &&
        error !== null &&
        "statusCode" in error &&
        typeof error.statusCode === "number"
    ) {
        return error.statusCode;
    }

    return 500;
};

// GET /api/employees
export const GET = async (request: NextRequest) => {
    try {
        // 1. Verify authentication.
        const session = await getCurrentSession();

        if (!session) {
            return createErrorResponse(
                "Authentication required.",
                "UNAUTHENTICATED",
                401
            );
        }

        const searchParams = request.nextUrl.searchParams;

        // 2. Read pagination parameters.
        const page = Number(searchParams.get("page") ?? 1);
        const limit = Number(searchParams.get("limit") ?? 10);

        if (
            !Number.isInteger(page) ||
            page < 1 ||
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            return createErrorResponse(
                "Invalid pagination parameters.",
                "INVALID_PAGINATION",
                400
            );
        }

        // 3. Read filter and sorting parameters.
        const roleParam = searchParams.get("role");
        const statusParam = searchParams.get("status");
        const sortOrderParam = searchParams.get("sortOrder");
        const sortByParam = searchParams.get("sortBy");

        // 4. Validate employee role.
        if (
            roleParam &&
            !["ORG_ADMIN", "VIEWER"].includes(roleParam)
        ) {
            return createErrorResponse(
                "Invalid employee role.",
                "INVALID_ROLE",
                400
            );
        }

        // 5. Validate employee status.
        if (
            statusParam &&
            !["ACTIVE", "INACTIVE", "ON_LEAVE"].includes(statusParam)
        ) {
            return createErrorResponse(
                "Invalid employee status.",
                "INVALID_STATUS",
                400
            );
        }

        // 6. Validate sorting order.
        if (
            sortOrderParam &&
            !["asc", "desc"].includes(sortOrderParam)
        ) {
            return createErrorResponse(
                "Invalid sort order.",
                "INVALID_SORT_ORDER",
                400
            );
        }

        // 7. Validate sorting field.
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

        if (
            sortByParam &&
            !allowedSortFields.includes(
                sortByParam as EmployeeSortField
            )
        ) {
            return createErrorResponse(
                "Invalid sort field.",
                "INVALID_SORT_FIELD",
                400
            );
        }

        // 8. Construct validated query parameters.
        const params: EmployeeListParams = {
            page,
            limit,
            search: searchParams.get("search") ?? undefined,
            organizationId:
                searchParams.get("organizationId") ?? undefined,
            department:
                searchParams.get("department") ?? undefined,
            role: (roleParam as EmployeeRole | null) ?? undefined,
            status: (statusParam as EmployeeStatus | null) ?? undefined,
            sortBy: (sortByParam as EmployeeSortField | null) ?? undefined,
            sortOrder:
                (sortOrderParam as "asc" | "desc" | null) ?? undefined,
        };

        // 9. Fetch employees.
        // The service enforces organization-level access.
        const employees = await listEmployees(
            session.user,
            params
        );

        const response: ApiResponse<typeof employees> = {
            success: true,
            data: employees,
        };

        return NextResponse.json(response, {
            headers: {
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        const status = getErrorStatus(error);

        const code =
            status === 401
                ? "UNAUTHENTICATED"
                : status === 403
                    ? "FORBIDDEN"
                    : status === 400
                        ? "INVALID_REQUEST"
                        : status === 404
                            ? "NOT_FOUND"
                            : "EMPLOYEE_LIST_FAILED";

        return createErrorResponse(
            status < 500 && error instanceof Error
                ? error.message
                : "Unable to retrieve employees.",
            code,
            status
        );
    }
};

// POST /api/employees
export const POST = async (request: NextRequest) => {
    try {
        // 1. Verify authentication.
        const session = await getCurrentSession();

        if (!session) {
            return createErrorResponse(
                "Authentication required.",
                "UNAUTHENTICATED",
                401
            );
        }

        // 2. Parse request body safely.
        let body: unknown;

        try {
            body = await request.json();
        } catch {
            return createErrorResponse(
                "Invalid JSON request body.",
                "INVALID_JSON",
                400
            );
        }

        // 3. Validate employee input.
        const { error, value } = createEmployeeSchema.validate(
            body,
            {
                abortEarly: false,
                stripUnknown: false,
            }
        );

        if (error) {
            return createErrorResponse(
                "Please correct the employee details.",
                "VALIDATION_ERROR",
                400,
                error.details.map((detail) => ({
                    message: detail.message,
                    path: detail.path,
                }))
            );
        }

        // 4. Create employee.
        // The service enforces role and organization permissions.
        const employee = createEmployee(
            session.user,
            value
        );

        const response: ApiResponse<typeof employee> = {
            success: true,
            data: employee,
            message: "Employee created successfully.",
        };

        return NextResponse.json(response, {
            status: 201,
            headers: {
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        const status = getErrorStatus(error);

        const code =
            status === 401
                ? "UNAUTHENTICATED"
                : status === 403
                    ? "FORBIDDEN"
                    : status === 404
                        ? "ORGANIZATION_NOT_FOUND"
                        : status === 409
                            ? "DUPLICATE_EMPLOYEE"
                            : status === 400
                                ? "INVALID_REQUEST"
                                : "EMPLOYEE_CREATE_FAILED";

        return createErrorResponse(
            status < 500 && error instanceof Error
                ? error.message
                : "Unable to create employee.",
            code,
            status
        );
    }
};