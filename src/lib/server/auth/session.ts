import "server-only";

import { cookies } from "next/headers";

import {
    getSession,
    deleteSession,
} from "@/lib/server/auth/session-store";

import type { AuthSession } from "@/types/auth";

const SESSION_COOKIE_NAME = "multi_tenant_session";

// Store the session token in a secure HTTP-only cookie.
export const setSessionCookie = async (
    token: string,
    expiresAt: string
): Promise<void> => {
    const cookieStore = await cookies();

    cookieStore.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires: new Date(expiresAt),
    });
};

// Read the token from the cookie and validate the session.
export const getCurrentSession = async (): Promise<AuthSession | null> => {
    const cookieStore = await cookies();

    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    return getSession(token);
};

// Invalidate the session and remove its cookie.
export const clearSessionCookie = async (): Promise<void> => {
    const cookieStore = await cookies();

    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (token) {
        deleteSession(token);
    }

    cookieStore.delete(SESSION_COOKIE_NAME);
};
