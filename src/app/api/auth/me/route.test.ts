
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    getCurrentSession: vi.fn(),
    clearSessionCookie: vi.fn(),
}));

vi.mock("@/lib/server/auth/session", () => ({
    getCurrentSession: mocks.getCurrentSession,
    clearSessionCookie: mocks.clearSessionCookie,
}));

import { GET } from "./route";

describe("GET /api/auth/me", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should return the current session when authenticated", async () => {
        const session = {
            userId: "user_001",
            role: "SUPER_ADMIN",
            expiresAt: "2027-01-01T00:00:00.000Z",
        };

        mocks.getCurrentSession.mockResolvedValue(session);

        const response = await GET();
        const body = await response.json();

        expect(response.status).toBe(200);
        expect(body).toEqual({
            success: true,
            data: session,
            message: "Session retrieved successfully.",
        });

        expect(mocks.clearSessionCookie).not.toHaveBeenCalled();
        expect(response.headers.get("Cache-Control")).toBe("no-store");
    });

    it("should return 401 when no valid session exists", async () => {
        mocks.getCurrentSession.mockResolvedValue(null);
        mocks.clearSessionCookie.mockResolvedValue(undefined);

        const response = await GET();
        const body = await response.json();

        expect(response.status).toBe(401);
        expect(body.success).toBe(false);
        expect(body.error.code).toBe("UNAUTHENTICATED");
        expect(mocks.clearSessionCookie).toHaveBeenCalledOnce();
        expect(response.headers.get("Cache-Control")).toBe("no-store");
    });

    it("should return 500 when retrieving the session fails", async () => {
        mocks.getCurrentSession.mockRejectedValue(
            new Error("Session retrieval failed")
        );

        const response = await GET();
        const body = await response.json();

        expect(response.status).toBe(500);
        expect(body.success).toBe(false);
        expect(body.error.code).toBe("INTERNAL_SERVER_ERROR");
    });

    it("should return 500 when clearing an invalid session cookie fails", async () => {
        mocks.getCurrentSession.mockResolvedValue(null);
        mocks.clearSessionCookie.mockRejectedValue(
            new Error("Cookie clearing failed")
        );

        const response = await GET();
        const body = await response.json();

        expect(response.status).toBe(500);
        expect(body.success).toBe(false);
        expect(body.error.code).toBe("INTERNAL_SERVER_ERROR");
        expect(mocks.clearSessionCookie).toHaveBeenCalledOnce();
    });
});
