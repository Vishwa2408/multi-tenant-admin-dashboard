
import { NextRequest, NextResponse } from "next/server";

import { getCurrentSession } from "@/lib/server/auth/session";
import { getDashboardSummary } from "@/lib/server/services/dashboard-service";

import type { ApiResponse } from "@/types/api";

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

// GET /api/dashboard
export const GET = async (request: NextRequest) => {
    try {
        const session = await getCurrentSession();

        if (!session) {
            return createErrorResponse(
                "Authentication required.",
                "UNAUTHENTICATED",
                401
            );
        }

        const organizationId =
            request.nextUrl.searchParams.get("organizationId");

        const summary = getDashboardSummary(
            session.user,
            organizationId
        );

        const response: ApiResponse<typeof summary> = {
            success: true,
            data: summary,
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
                        ? "NOT_FOUND"
                        : "DASHBOARD_FETCH_FAILED";

        return createErrorResponse(
            status < 500 && error instanceof Error
                ? error.message
                : "Unable to retrieve dashboard data.",
            code,
            status
        );
    }
};
