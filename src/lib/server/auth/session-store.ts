import "server-only";

import { randomBytes } from "node:crypto";

import type { AuthSession, AuthUser } from "@/types/auth";

// Session expires after 8 hours.
const SESSION_DURATION = 8 * 60 * 60 * 1000;

interface StoredSession {
    session: AuthSession;
    expiresAtTimestamp: number;
}

interface SessionStore {
    sessions: Map<string, StoredSession>;
}

// Preserve sessions during Next.js development hot reloads.
declare global {
    var multiTenantSessionStore: SessionStore | undefined;
}

const createSessionStore = (): SessionStore => ({
    sessions: new Map<string, StoredSession>(),
});

const getSessionStore = (): SessionStore => {
    if (!globalThis.multiTenantSessionStore) {
        globalThis.multiTenantSessionStore = createSessionStore();
    }

    return globalThis.multiTenantSessionStore;
};

// Generate a cryptographically secure session token.
export const createSession = (
    user: AuthUser
): { token: string; session: AuthSession } => {
    const store = getSessionStore();

    // Remove expired sessions before creating a new one.
    const now = Date.now();

    for (const [token, storedSession] of store.sessions.entries()) {
        if (storedSession.expiresAtTimestamp <= now) {
            store.sessions.delete(token);
        }
    }

    const token = randomBytes(32).toString("hex");

    const expiresAtTimestamp = now + SESSION_DURATION;

    const session: AuthSession = {
        user,
        expiresAt: new Date(expiresAtTimestamp).toISOString(),
    };

    store.sessions.set(token, {
        session,
        expiresAtTimestamp,
    });

    return {
        token,
        session,
    };
};

// Retrieve and validate an existing session.
export const getSession = (
    token: string | undefined
): AuthSession | null => {
    if (!token) {
        return null;
    }

    const store = getSessionStore();
    const storedSession = store.sessions.get(token);

    if (!storedSession) {
        return null;
    }

    // Reject and remove expired sessions.
    if (storedSession.expiresAtTimestamp <= Date.now()) {
        store.sessions.delete(token);
        return null;
    }

    return storedSession.session;
};

// Invalidate a session during logout.
export const deleteSession = (
    token: string | undefined
): void => {
    if (!token) {
        return;
    }

    const store = getSessionStore();

    store.sessions.delete(token);
};
