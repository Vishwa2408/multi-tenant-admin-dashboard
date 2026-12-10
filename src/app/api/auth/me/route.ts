import { NextResponse } from "next/server";

import type { ApiResponse, ApiFailure } from "@/types/api";
import type { AuthSession } from "@/types/auth";

import { getCurrentSession } from "@/lib/server/auth/session";
import { clearSessionCookie } from "@/lib/server/auth/session";

export const runtime = "nodejs";

export const GET = async () => {
    try {
        const session = await getCurrentSession();

        if (!session) {
            // Remove an expired or invalid cookie.
            await clearSessionCookie();

            return NextResponse.json<ApiFailure>(
                {
                    success: false,
                    error: {
                        code: "UNAUTHENTICATED",
                        message: "Your session has expired. Please log in again.",
                    },
                },
                {
                    status: 401,
                    headers: {
                        "Cache-Control": "no-store",
                    },
                }
            );
        }

        const response: ApiResponse<AuthSession> = {
            success: true,
            data: session,
            message: "Session retrieved successfully.",
        };

        return NextResponse.json(response, {
            status: 200,
            headers: {
                "Cache-Control": "no-store",
            },
        });
    } catch {
        return NextResponse.json<ApiFailure>(
            {
                success: false,
                error: {
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Unable to retrieve your session.",
                },
            },
            { status: 500 }
        );
    }
};
