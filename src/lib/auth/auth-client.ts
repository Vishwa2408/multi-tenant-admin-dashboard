import { apiRequest } from "@/lib/api/client";

import type {
    AuthSession,
    LoginCredentials,
} from "@/types/auth";

export const loginUser = async (
    credentials: LoginCredentials
): Promise<AuthSession> => {
    return apiRequest<AuthSession>("/auth/login", {
        method: "POST",
        data: credentials,
    });
};

export const getCurrentUser = async (): Promise<AuthSession> => {
    return apiRequest<AuthSession>("/auth/me", {
        method: "GET",
    });
};

export const logoutUser = async (): Promise<void> => {
    await apiRequest<null>("/auth/logout", {
        method: "POST",
    });
};
