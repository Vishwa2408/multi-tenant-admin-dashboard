
import { NextRequest, NextResponse } from "next/server";

import { getCurrentSession } from "@/lib/server/auth/session";
import { getImportJob } from "@/lib/server/services/import-service";

import type { ApiResponse } from "@/types/api";

interface RouteContext {
    params: Promise<{ id: string }>;
}

const createErrorResponse = (
    message: string,
    code: string,
    status: number
) => {
    const response: ApiResponse<never> = {
        success: false,
        error: { code, message },
    };

    return NextResponse.json(response, { status });
};
const getErrorCode = (error: unknown): string => {
    if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        typeof error.code === "string"
    ) {
        return error.code;
    }

    return "IMPORT_FETCH_FAILED";
};

export const GET = async (
    _request: NextRequest,
    context: RouteContext
) => {
    try {
        const session = await getCurrentSession();

        if (!session) {
            return createErrorResponse(
                "Authentication required.",
                "UNAUTHENTICATED",
                401
            );
        }

        const { id } = await context.params;
        const job = getImportJob(session.user, id);

        const response: ApiResponse<typeof job> = {
            success: true,
            data: job,
        };

        return NextResponse.json(response, {
            headers: { "Cache-Control": "no-store" },
        });
    } catch (error) {
        const status =
            typeof error === "object" &&
                error !== null &&
                "statusCode" in error &&
                typeof error.statusCode === "number"
                ? error.statusCode
                : 500;

        return createErrorResponse(
            status < 500 && error instanceof Error
                ? error.message
                : "Unable to retrieve import progress.",
            getErrorCode(error),
            status
        );
    }
};