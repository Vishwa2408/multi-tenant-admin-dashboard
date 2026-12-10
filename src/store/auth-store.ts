import { create } from "zustand";

import {
    loginUser as loginUserApi,
    getCurrentUser,
    logoutUser as logoutUserApi,
} from "@/lib/auth/auth-client";

import { ApiError } from "@/lib/api/client";

import type {
    AuthUser,
    LoginCredentials,
} from "@/types/auth";

interface AuthState {
    user: AuthUser | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    activeOrganizationId: string | null;
    authError: string | null;

    setUser: (user: AuthUser | null) => void;
    setLoading: (loading: boolean) => void;
    setActiveOrganization: (organizationId: string | null) => void;

    login: (credentials: LoginCredentials) => Promise<void>;
    initializeAuth: () => Promise<void>;
    logout: () => Promise<void>;

    clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    activeOrganizationId: null,
    authError: null,

    setUser: (user) =>
        set({
            user,
            isAuthenticated: !!user,
            activeOrganizationId: user?.organizationId ?? null,
            authError: null,
            isLoading: false,
        }),

    setLoading: (loading) =>
        set({ isLoading: loading }),

    setActiveOrganization: (organizationId) =>
        set({ activeOrganizationId: organizationId }),

    login: async (credentials) => {
        set({
            isLoading: true,
            authError: null,
        });

        try {
            const session = await loginUserApi(credentials);

            set({
                user: session.user,
                isAuthenticated: true,
                activeOrganizationId:
                    session.user.organizationId ?? null,
                isLoading: false,
                authError: null,
            });
        } catch (error) {
            set({
                isLoading: false,
                authError:
                    error instanceof Error
                        ? error.message
                        : "Unable to log in. Please try again.",
            });

            throw error;
        }
    },

    initializeAuth: async () => {
        set({
            isLoading: true,
            authError: null,
        });

        try {
            const session = await getCurrentUser();

            set({
                user: session.user,
                isAuthenticated: true,
                activeOrganizationId:
                    session.user.organizationId ?? null,
                isLoading: false,
                authError: null,
            });
        } catch (error) {
            if (error instanceof ApiError && error.status === 401) {
                set({
                    user: null,
                    isAuthenticated: false,
                    activeOrganizationId: null,
                    isLoading: false,
                    authError: null,
                });

                return;
            }

            // Keep authentication errors separate from session expiry.
            set({
                isLoading: false,
                authError:
                    error instanceof Error
                        ? error.message
                        : "Unable to restore your session.",
            });
        }
    },

    logout: async () => {
        set({
            isLoading: true,
            authError: null,
        });

        try {
            await logoutUserApi();

            set({
                user: null,
                isAuthenticated: false,
                activeOrganizationId: null,
                isLoading: false,
                authError: null,
            });
        } catch (error) {
            // Keep the current user state if the server logout fails.
            set({
                isLoading: false,
                authError:
                    error instanceof Error
                        ? error.message
                        : "Unable to log out. Please try again.",
            });

            throw error;
        }
    },

    clearAuth: () =>
        set({
            user: null,
            isAuthenticated: false,
            activeOrganizationId: null,
            isLoading: false,
            authError: null,
        }),
}));
