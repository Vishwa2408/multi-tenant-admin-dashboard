import "server-only";

import type { AuthUser, UserRole } from "@/types/auth";

export class AuthorizationError extends Error {
    statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.name = "AuthorizationError";
        this.statusCode = statusCode;
    }
}

// 1. Check whether the user is authenticated.
export const requireAuthentication = (
    user: AuthUser | null
): AuthUser => {
    if (!user) {
        throw new AuthorizationError(
            "Authentication required.",
            401
        );
    }

    const validRoles: UserRole[] = [
        "SUPER_ADMIN",
        "ORG_ADMIN",
        "VIEWER",
    ];

    if (!validRoles.includes(user.role)) {
        throw new AuthorizationError(
            "Invalid user role.",
            403
        );
    }

    if (
        user.role === "SUPER_ADMIN" &&
        user.organizationId !== null
    ) {
        throw new AuthorizationError(
            "Invalid Super Admin organization assignment.",
            403
        );
    }

    if (
        user.role !== "SUPER_ADMIN" &&
        (!user.organizationId ||
            !user.organizationId.trim())
    ) {
        throw new AuthorizationError(
            "User is not assigned to an organization.",
            403
        );
    }

    return user;
};

// 2. Check whether the user has an allowed role.
export const requireRole = (
    user: AuthUser | null,
    allowedRoles: UserRole[]
): AuthUser => {
    const authenticatedUser = requireAuthentication(user);

    if (!allowedRoles.includes(authenticatedUser.role)) {
        throw new AuthorizationError(
            "You do not have permission to perform this action.",
            403
        );
    }

    return authenticatedUser;
};

// 3. Check access to a particular organization.
export const requireOrganizationAccess = (
    user: AuthUser | null,
    requestedOrganizationId: string
): AuthUser => {
    const authenticatedUser = requireAuthentication(user);

    if (!requestedOrganizationId) {
        throw new AuthorizationError(
            "Organization ID is required.",
            400
        );
    }

    // Super Admin can access any organization.
    if (authenticatedUser.role === "SUPER_ADMIN") {
        return authenticatedUser;
    }

    // Other users can access only their assigned organization.
    if (
        authenticatedUser.organizationId !== requestedOrganizationId
    ) {
        throw new AuthorizationError(
            "You cannot access another organization's data.",
            403
        );
    }

    return authenticatedUser;
};

// 4. Get the organization scope for the authenticated user.
export const getOrganizationScope = (
    user: AuthUser | null
): string | null => {
    const authenticatedUser = requireAuthentication(user);

    // Super Admin can work across organizations.
    return authenticatedUser.role === "SUPER_ADMIN"
        ? null
        : authenticatedUser.organizationId;
};
