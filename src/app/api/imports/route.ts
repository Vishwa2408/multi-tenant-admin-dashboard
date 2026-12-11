
import { NextRequest, NextResponse } from "next/server";

import { getCurrentSession } from "@/lib/server/auth/session";
import { createImportJob } from "@/lib/server/services/import-service";

import type { ImportEmployeeRow } from "@/features/imports/types/import";
import type { ApiResponse } from "@/types/api";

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

export const POST = async (request: NextRequest) => {
    try {
        const session = await getCurrentSession();

        if (!session) {
            return createErrorResponse(
                "Authentication required.",
                "UNAUTHENTICATED",
                401
            );
        }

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

        if (
            typeof body !== "object" ||
            body === null ||
            !("rows" in body) ||
            !Array.isArray(body.rows)
        ) {
            return createErrorResponse(
                "Please provide valid import rows.",
                "INVALID_IMPORT_DATA",
                400
            );
        }

        const organizationId =
            "organizationId" in body &&
                typeof body.organizationId === "string"
                ? body.organizationId
                : undefined;

        const job = createImportJob(
            session.user,
            body.rows as ImportEmployeeRow[],
            organizationId
        );

        const response: ApiResponse<typeof job> = {
            success: true,
            data: job,
            message: "Import preview created successfully.",
        };

        return NextResponse.json(response, {
            status: 201,
            headers: { "Cache-Control": "no-store" },
        });
    } catch (error) {
        const status = getErrorStatus(error);

        const message =
            status < 500 && error instanceof Error
                ? error.message
                : "Unable to create the import preview.";

        const code =
            error &&
                typeof error === "object" &&
                "code" in error &&
                typeof error.code === "string"
                ? error.code
                : "IMPORT_CREATE_FAILED";

        return createErrorResponse(message, code, status);
    }
};
