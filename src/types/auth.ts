export type UserRole = "SUPER_ADMIN" | "ORG_ADMIN" | "VIEWER";

export interface AuthUser {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    organizationId: string | null;
    avatar?: string;
}

export interface AuthSession {
    user: AuthUser;
    expiresAt: string;
}

export interface LoginCredentials {
    email: string;
    password: string;
}
