
import { NextRequest, NextResponse } from "next/server";

import {
    getEmployeeById,
    updateEmployee,
    deleteEmployee,
} from "@/lib/server/services/employee-service";

import { getCurrentSession } from "@/lib/server/auth/session";

import { updateEmployeeSchema } from "@/features/employees/schemas/employee-schema";

import type { ApiResponse } from "@/types/api";

interface RouteContext {
    params: Promise<{
        id: string;
    }>;
}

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

// GET /api/employees/:id
export const GET = async (
    _request: NextRequest,
    context: RouteContext
) => {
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

        // 2. Get employee ID from route parameters.
        const { id } = await context.params;

        // 3. Fetch employee.
        const employee = getEmployeeById(
            session.user,
            id
        );

        const response: ApiResponse<typeof employee> = {
            success: true,
            data: employee,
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
                    : status === 404
                        ? "EMPLOYEE_NOT_FOUND"
                        : status === 400
                            ? "INVALID_REQUEST"
                            : "EMPLOYEE_FETCH_FAILED";

        return createErrorResponse(
            status < 500 && error instanceof Error
                ? error.message
                : "Unable to retrieve employee.",
            code,
            status
        );
    }
};

// PATCH /api/employees/:id
export const PATCH = async (
    request: NextRequest,
    context: RouteContext
) => {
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

        // 2. Get employee ID.
        const { id } = await context.params;

        // 3. Parse request body safely.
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

        // 4. Validate update input.
        const { error, value } = updateEmployeeSchema.validate(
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

        // 5. Update employee.
        // Service checks role, organization and version.
        const employee = updateEmployee(
            session.user,
            id,
            value
        );

        const response: ApiResponse<typeof employee> = {
            success: true,
            data: employee,
            message: "Employee updated successfully.",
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
                    : status === 404
                        ? "EMPLOYEE_NOT_FOUND"
                        : status === 409
                            ? "VERSION_CONFLICT"
                            : status === 400
                                ? "INVALID_REQUEST"
                                : "EMPLOYEE_UPDATE_FAILED";

        return createErrorResponse(
            status < 500 && error instanceof Error
                ? error.message
                : "Unable to update employee.",
            code,
            status
        );
    }
};

// DELETE /api/employees/:id
export const DELETE = async (
    _request: NextRequest,
    context: RouteContext
) => {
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

        // 2. Get employee ID.
        const { id } = await context.params;

        // 3. Delete employee.
        deleteEmployee(session.user, id);

        const response: ApiResponse<null> = {
            success: true,
            data: null,
            message: "Employee deleted successfully.",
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
                    : status === 404
                        ? "EMPLOYEE_NOT_FOUND"
                        : status === 400
                            ? "INVALID_REQUEST"
                            : "EMPLOYEE_DELETE_FAILED";

        return createErrorResponse(
            status < 500 && error instanceof Error
                ? error.message
                : "Unable to delete employee.",
            code,
            status
        );
    }
};