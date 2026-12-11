
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    clearSessionCookie: vi.fn(),
}));

vi.mock("@/lib/server/auth/session", () => ({
    clearSessionCookie: mocks.clearSessionCookie,
}));

import { POST } from "./route";

describe("POST /api/auth/logout", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should successfully log out and clear the session cookie", async () => {
        mocks.clearSessionCookie.mockResolvedValue(undefined);

        const response = await POST();
        const body = await response.json();

        expect(response.status).toBe(200);
        expect(body).toEqual({
            success: true,
            data: null,
            message: "Logged out successfully.",
        });

        expect(mocks.clearSessionCookie).toHaveBeenCalledOnce();
    });

    it("should return 500 when clearing the session cookie fails", async () => {
        mocks.clearSessionCookie.mockRejectedValue(
            new Error("Cookie clearing failed")
        );

        const response = await POST();
        const body = await response.json();

        expect(response.status).toBe(500);
        expect(body.success).toBe(false);
        expect(body.error.code).toBe("INTERNAL_SERVER_ERROR");
        expect(mocks.clearSessionCookie).toHaveBeenCalledOnce();
    });

    it("should return a no-store cache header after successful logout", async () => {
        mocks.clearSessionCookie.mockResolvedValue(undefined);

        const response = await POST();

        expect(response.headers.get("Cache-Control")).toBe("no-store");
    });
});
