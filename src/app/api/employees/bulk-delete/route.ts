
import { NextRequest, NextResponse } from "next/server";

import { getCurrentSession } from "@/lib/server/auth/session";

import {
    bulkDeleteEmployees,
} from "@/lib/server/services/employee-service";

import type { ApiResponse } from "@/types/api";

// Standard API error response.
const createErrorResponse = (
    message: string,
    code: string,
    status: number
) => {
    const response: ApiResponse<never> = {
        success: false,
        error: {
            code,
            message,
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

// POST /api/employees/bulk-delete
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

        // 3. Validate request structure.
        if (
            typeof body !== "object" ||
            body === null ||
            Array.isArray(body)
        ) {
            return createErrorResponse(
                "Invalid request body.",
                "VALIDATION_ERROR",
                400
            );
        }

        const requestBody = body as Record<string, unknown>;

        // Reject unexpected properties.
        if (
            Object.keys(requestBody).length !== 1 ||
            !Object.prototype.hasOwnProperty.call(
                requestBody,
                "employeeIds"
            )
        ) {
            return createErrorResponse(
                "Only employeeIds is allowed.",
                "INVALID_REQUEST_FIELDS",
                400
            );
        }

        const { employeeIds } = requestBody;

        // 4. Validate employee IDs.
        if (
            !Array.isArray(employeeIds) ||
            employeeIds.length === 0 ||
            employeeIds.length > 100 ||
            !employeeIds.every(
                (id) =>
                    typeof id === "string" &&
                    id.trim().length > 0
            )
        ) {
            return createErrorResponse(
                "Select between 1 and 100 valid employees.",
                "INVALID_EMPLOYEE_SELECTION",
                400
            );
        }

        // 5. Delete employees.
        // Service verifies role and organization access for every ID.
        const result = bulkDeleteEmployees(
            session.user,
            employeeIds
        );

        const response: ApiResponse<typeof result> = {
            success: true,
            data: result,
            message: `${result.deletedCount} employee(s) deleted successfully.`,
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
                            : "BULK_DELETE_FAILED";

        return createErrorResponse(
            status < 500 && error instanceof Error
                ? error.message
                : "Unable to delete employees.",
            code,
            status
        );
    }
};