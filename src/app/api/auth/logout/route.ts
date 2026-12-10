import { NextResponse } from "next/server";

import type { ApiResponse } from "@/types/api";

import { clearSessionCookie } from "@/lib/server/auth/session";

export const runtime = "nodejs";

export const POST = async () => {
    try {
        await clearSessionCookie();

        const response: ApiResponse<null> = {
            success: true,
            data: null,
            message: "Logged out successfully.",
        };

        return NextResponse.json(response, {
            status: 200,
            headers: {
                "Cache-Control": "no-store",
            },
        });
    } catch {
        return NextResponse.json(
            {
                success: false,
                error: {
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Unable to log out. Please try again.",
                },
            },
            { status: 500 }
        );
    }
};
