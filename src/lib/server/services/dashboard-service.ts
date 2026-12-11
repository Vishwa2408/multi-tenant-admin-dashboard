
import "server-only";

import type { AuthUser } from "@/types/auth";

import { getDatabase } from "@/lib/server/mock-db/database";
import {
    getOrganizationScope,
    requireAuthentication,
    requireOrganizationAccess,
} from "@/lib/permissions/authorization";

export class DashboardServiceError extends Error {
    statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.name = "DashboardServiceError";
        this.statusCode = statusCode;
    }
}

export const getDashboardSummary = (
    user: AuthUser,
    requestedOrganizationId?: string | null
) => {
    const authenticatedUser = requireAuthentication(user);
    const database = getDatabase();

    const selectedOrganizationId =
        requestedOrganizationId?.trim() || null;

    // Non-Super Admin users can access only their assigned organization.
    if (
        authenticatedUser.role !== "SUPER_ADMIN" &&
        selectedOrganizationId
    ) {
        requireOrganizationAccess(
            authenticatedUser,
            selectedOrganizationId
        );
    }

    // Validate the selected organization for Super Admin.
    if (
        authenticatedUser.role === "SUPER_ADMIN" &&
        selectedOrganizationId
    ) {
        const organizationExists = database.organizations.some(
            (organization) =>
                organization.id === selectedOrganizationId
        );

        if (!organizationExists) {
            throw new DashboardServiceError(
                "Organization not found.",
                404
            );
        }
    }

    // Super Admin: selected organization or all organizations.
    // Other roles: always their assigned organization.
    const organizationScope =
        authenticatedUser.role === "SUPER_ADMIN"
            ? selectedOrganizationId
            : getOrganizationScope(authenticatedUser);

    // Filter employees according to the authorized scope.
    const employees = database.employees.filter(
        (employee) =>
            organizationScope === null ||
            employee.organizationId === organizationScope
    );

    const activeEmployees = employees.filter(
        (employee) => employee.status === "ACTIVE"
    ).length;

    const inactiveEmployees = employees.filter(
        (employee) => employee.status === "INACTIVE"
    ).length;

    const employeesOnLeave = employees.filter(
        (employee) => employee.status === "ON_LEAVE"
    ).length;

    const recentEmployees = [...employees]
        .sort(
            (first, second) =>
                new Date(second.createdAt).getTime() -
                new Date(first.createdAt).getTime()
        )
        .slice(0, 5);

    return {
        totalEmployees: employees.length,
        activeEmployees,
        inactiveEmployees,
        employeesOnLeave,
        // Always report the platform-wide organization count.
        totalOrganizations: database.organizations.length,
        recentEmployees,
    };
};