import { NextResponse } from "next/server";

import type { ApiResponse, ApiFailure } from "@/types/api";
import type { AuthSession } from "@/types/auth";

import { authenticateCredentials } from "@/lib/server/auth/credentials";
import { createSession } from "@/lib/server/auth/session-store";
import { setSessionCookie } from "@/lib/server/auth/session";

export const runtime = "nodejs";

export const POST = async (request: Request) => {
    try {
        // Read the submitted credentials.
        let body: unknown;

        try {
            body = await request.json();
        } catch {
            return NextResponse.json<ApiFailure>(
                {
                    success: false,
                    error: {
                        code: "INVALID_REQUEST",
                        message: "Invalid request body.",
                    },
                },
                { status: 400 }
            );
        }

        if (!body || typeof body !== "object") {
            return NextResponse.json<ApiFailure>(
                {
                    success: false,
                    error: {
                        code: "INVALID_REQUEST",
                        message: "Email and password are required.",
                    },
                },
                { status: 400 }
            );
        }

        const { email, password } = body as Record<string, unknown>;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return NextResponse.json<ApiFailure>(
                {
                    success: false,
                    error: {
                        code: "INVALID_CREDENTIALS",
                        message: "Please provide a valid email and password.",
                    },
                },
                { status: 400 }
            );
        }

        // Verify credentials against the server-side mock database.
        const user = authenticateCredentials(email, password);

        if (!user) {
            return NextResponse.json<ApiFailure>(
                {
                    success: false,
                    error: {
                        code: "INVALID_CREDENTIALS",
                        message: "Invalid email or password.",
                    },
                },
                { status: 401 }
            );
        }

        // Create a server-side session.
        const { token, session } = createSession(user);

        // Store the session token in an HTTP-only cookie.
        await setSessionCookie(token, session.expiresAt);

        const response: ApiResponse<AuthSession> = {
            success: true,
            data: session,
            message: "Login successful.",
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
                    message: "Something went wrong while logging in.",
                },
            },
            { status: 500 }
        );
    }
};
