import { NextRequest, NextResponse } from "next/server";

import { getCurrentSession } from "@/lib/server/auth/session";
import {
    getOrganizationById,
    updateOrganization,
} from "@/lib/server/services/organization-service";
import type { UpdateOrganizationInput } from "@/types/organization";

export const dynamic = "force-dynamic";

interface RouteContext {
    params: Promise<{
        id: string;
    }>;
}

const errorResponse = (
    error: unknown,
    fallbackMessage: string
) => {
    const statusCode =
        error instanceof Error && "statusCode" in error
            ? Number(error.statusCode)
            : 500;

    const code =
        error instanceof Error && "code" in error
            ? String(error.code)
            : "INTERNAL_SERVER_ERROR";

    const message =
        statusCode >= 400 && statusCode < 500 && error instanceof Error
            ? error.message
            : fallbackMessage;

    return NextResponse.json(
        {
            success: false,
            error: {
                code,
                message,
            },
        },
        {
            status:
                statusCode >= 400 && statusCode <= 599
                    ? statusCode
                    : 500,
        }
    );
};

// GET /api/organizations/[id]
export const GET = async (
    _request: NextRequest,
    { params }: RouteContext
) => {
    try {
        const session = await getCurrentSession();

        if (!session) {
            return NextResponse.json(
                {
                    success: false,
                    error: {
                        code: "UNAUTHORIZED",
                        message: "Authentication is required.",
                    },
                },
                { status: 401 }
            );
        }

        const { id } = await params;

        const organization = getOrganizationById(
            session.user,
            id
        );

        return NextResponse.json(
            {
                success: true,
                data: organization,
            },
            {
                headers: {
                    "Cache-Control": "no-store",
                },
            }
        );
    } catch (error) {
        return errorResponse(
            error,
            "Unable to fetch organization."
        );
    }
};

// PATCH /api/organizations/[id]
export const PATCH = async (
    request: NextRequest,
    { params }: RouteContext
) => {
    try {
        const session = await getCurrentSession();

        if (!session) {
            return NextResponse.json(
                {
                    success: false,
                    error: {
                        code: "UNAUTHORIZED",
                        message: "Authentication is required.",
                    },
                },
                { status: 401 }
            );
        }

        const { id } = await params;

        let body: unknown;

        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                {
                    success: false,
                    error: {
                        code: "INVALID_REQUEST_BODY",
                        message: "Please provide valid JSON.",
                    },
                },
                { status: 400 }
            );
        }

        if (
            typeof body !== "object" ||
            body === null ||
            Array.isArray(body)
        ) {
            return NextResponse.json(
                {
                    success: false,
                    error: {
                        code: "INVALID_REQUEST_BODY",
                        message: "Request body must be a JSON object.",
                    },
                },
                { status: 400 }
            );
        }

        const input = body as Record<string, unknown>;

        const allowedFields = [
            "name",
            "slug",
            "email",
            "industry",
            "location",
            "status",
        ] as const;

        const invalidField = Object.keys(input).some(
            (field) => !allowedFields.includes(
                field as (typeof allowedFields)[number]
            )
        );

        if (invalidField) {
            return NextResponse.json(
                {
                    success: false,
                    error: {
                        code: "INVALID_UPDATE_FIELD",
                        message: "One or more fields cannot be updated.",
                    },
                },
                { status: 400 }
            );
        }

        if (Object.keys(input).length === 0) {
            return NextResponse.json(
                {
                    success: false,
                    error: {
                        code: "EMPTY_UPDATE",
                        message: "At least one field must be updated.",
                    },
                },
                { status: 400 }
            );
        }

        const textFields = [
            "name",
            "slug",
            "email",
            "industry",
            "location",
        ] as const;

        for (const field of textFields) {
            if (
                input[field] !== undefined &&
                typeof input[field] !== "string"
            ) {
                return NextResponse.json(
                    {
                        success: false,
                        error: {
                            code: "INVALID_FIELD_VALUE",
                            message: `${field} must be a string.`,
                        },
                    },
                    { status: 400 }
                );
            }
        }

        if (
            input.status !== undefined &&
            input.status !== "ACTIVE" &&
            input.status !== "INACTIVE"
        ) {
            return NextResponse.json(
                {
                    success: false,
                    error: {
                        code: "INVALID_STATUS",
                        message: "Status must be ACTIVE or INACTIVE.",
                    },
                },
                { status: 400 }
            );
        }

        const updates: UpdateOrganizationInput = {};

        for (const field of textFields) {
            const value = input[field];

            if (typeof value === "string") {
                updates[field] = value;
            }
        }

        if (
            input.status === "ACTIVE" ||
            input.status === "INACTIVE"
        ) {
            updates.status = input.status;
        }

        const organization = updateOrganization(
            session.user,
            id,
            updates
        );

        return NextResponse.json(
            {
                success: true,
                data: organization,
            },
            {
                headers: {
                    "Cache-Control": "no-store",
                },
            }
        );
    } catch (error) {
        return errorResponse(
            error,
            "Unable to update organization."
        );
    }
};
