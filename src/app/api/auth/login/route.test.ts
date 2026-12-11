
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    authenticateCredentials: vi.fn(),
    createSession: vi.fn(),
    setSessionCookie: vi.fn(),
}));

vi.mock("@/lib/server/auth/credentials", () => ({
    authenticateCredentials: mocks.authenticateCredentials,
}));

vi.mock("@/lib/server/auth/session-store", () => ({
    createSession: mocks.createSession,
}));

vi.mock("@/lib/server/auth/session", () => ({
    setSessionCookie: mocks.setSessionCookie,
}));

import { POST } from "./route";

const createRequest = (body: unknown) =>
    new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
    });

const createInvalidJsonRequest = () =>
    new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: "{invalid-json",
    });

describe("POST /api/auth/login", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should return 400 for malformed JSON", async () => {
        const response = await POST(createInvalidJsonRequest());
        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.success).toBe(false);
        expect(body.error.code).toBe("INVALID_REQUEST");
        expect(mocks.authenticateCredentials).not.toHaveBeenCalled();
    });

    it("should return 400 when the request body is null", async () => {
        const response = await POST(createRequest(null));
        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.error.code).toBe("INVALID_REQUEST");
    });

    it("should return 400 when email is missing", async () => {
        const response = await POST(
            createRequest({ password: "password123" })
        );
        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.error.code).toBe("INVALID_CREDENTIALS");
        expect(mocks.authenticateCredentials).not.toHaveBeenCalled();
    });

    it("should return 400 when password is missing", async () => {
        const response = await POST(
            createRequest({ email: "admin@example.com" })
        );
        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.error.code).toBe("INVALID_CREDENTIALS");
        expect(mocks.authenticateCredentials).not.toHaveBeenCalled();
    });

    it("should return 400 when email contains only whitespace", async () => {
        const response = await POST(
            createRequest({
                email: "   ",
                password: "password123",
            })
        );
        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.error.code).toBe("INVALID_CREDENTIALS");
        expect(mocks.authenticateCredentials).not.toHaveBeenCalled();
    });

    it("should return 401 when credentials are incorrect", async () => {
        mocks.authenticateCredentials.mockReturnValue(null);

        const response = await POST(
            createRequest({
                email: "admin@example.com",
                password: "wrong-password",
            })
        );
        const body = await response.json();

        expect(response.status).toBe(401);
        expect(body.success).toBe(false);
        expect(body.error.code).toBe("INVALID_CREDENTIALS");
        expect(mocks.authenticateCredentials).toHaveBeenCalledWith(
            "admin@example.com",
            "wrong-password"
        );
        expect(mocks.createSession).not.toHaveBeenCalled();
        expect(mocks.setSessionCookie).not.toHaveBeenCalled();
    });

    it("should log in successfully and create a session cookie", async () => {
        const user = { id: "user_001" };
        const expiresAt = new Date("2027-01-01T00:00:00.000Z");
        const session = {
            userId: "user_001",
            expiresAt,
        };

        mocks.authenticateCredentials.mockReturnValue(user);
        mocks.createSession.mockReturnValue({
            token: "mock-session-token",
            session,
        });
        mocks.setSessionCookie.mockResolvedValue(undefined);

        const response = await POST(
            createRequest({
                email: "admin@example.com",
                password: "correct-password",
            })
        );
        const body = await response.json();

        expect(response.status).toBe(200);
        expect(body.success).toBe(true);
        expect(body.message).toBe("Login successful.");
        expect(body.data.userId).toBe("user_001");

        expect(mocks.authenticateCredentials).toHaveBeenCalledWith(
            "admin@example.com",
            "correct-password"
        );
        expect(mocks.createSession).toHaveBeenCalledWith(user);
        expect(mocks.setSessionCookie).toHaveBeenCalledWith(
            "mock-session-token",
            expiresAt
        );

        expect(response.headers.get("Cache-Control")).toBe("no-store");
    });

    it("should return 500 when session creation fails", async () => {
        mocks.authenticateCredentials.mockReturnValue({ id: "user_001" });
        mocks.createSession.mockImplementation(() => {
            throw new Error("Session creation failed");
        });

        const response = await POST(
            createRequest({
                email: "admin@example.com",
                password: "correct-password",
            })
        );
        const body = await response.json();

        expect(response.status).toBe(500);
        expect(body.success).toBe(false);
        expect(body.error.code).toBe("INTERNAL_SERVER_ERROR");
        expect(mocks.setSessionCookie).not.toHaveBeenCalled();
    });

    it("should return 500 when setting the session cookie fails", async () => {
        mocks.authenticateCredentials.mockReturnValue({ id: "user_001" });
        mocks.createSession.mockReturnValue({
            token: "mock-session-token",
            session: {
                userId: "user_001",
                expiresAt: new Date("2027-01-01T00:00:00.000Z"),
            },
        });
        mocks.setSessionCookie.mockRejectedValue(
            new Error("Cookie operation failed")
        );

        const response = await POST(
            createRequest({
                email: "admin@example.com",
                password: "correct-password",
            })
        );
        const body = await response.json();

        expect(response.status).toBe(500);
        expect(body.success).toBe(false);
        expect(body.error.code).toBe("INTERNAL_SERVER_ERROR");
    });
});
