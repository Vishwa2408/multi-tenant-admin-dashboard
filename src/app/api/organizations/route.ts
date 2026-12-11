
import { NextResponse } from "next/server";

import { getCurrentSession } from "@/lib/server/auth/session";
import { listOrganizations } from "@/lib/server/services/organization-service";

export const dynamic = "force-dynamic";

export const GET = async () => {
    try {
        // 1. Get the authenticated session.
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

        // 2. Fetch organizations based on the authenticated user's role.
        const organizations = listOrganizations(session.user);

        // 3. Return the organizations.
        return NextResponse.json(
            {
                success: true,
                data: organizations,
            },
            {
                headers: {
                    "Cache-Control": "no-store",
                },
            }
        );
    } catch (error) {
        const statusCode =
            error instanceof Error && "statusCode" in error
                ? Number(error.statusCode)
                : 500;

        const code =
            error instanceof Error && "code" in error
                ? String(error.code)
                : "INTERNAL_SERVER_ERROR";

        const message =
            error instanceof Error
                ? error.message
                : "Unable to fetch organizations.";

        return NextResponse.json(
            {
                success: false,
                error: {
                    code,
                    message,
                },
            },
            { status: statusCode }
        );
    }
};
