
import { NextRequest, NextResponse } from "next/server";

import { getCurrentSession } from "@/lib/server/auth/session";
import { retryFailedImportRows } from "@/lib/server/services/import-service";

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

export const POST = async (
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
        const summary = retryFailedImportRows(session.user, id);

        const response: ApiResponse<typeof summary> = {
            success: true,
            data: summary,
            message: "Failed rows are ready to retry.",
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
                : "Unable to retry failed rows.",
            "IMPORT_RETRY_FAILED",
            status
        );
    }
};
