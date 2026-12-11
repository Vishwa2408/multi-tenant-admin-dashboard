import "server-only";

import type { AuthUser } from "@/types/auth";

import { getDatabase } from "@/lib/server/mock-db/database";
import {
    getOrganizationScope,
    requireAuthentication,
} from "@/lib/permissions/authorization";

export const getDashboardSummary = (user: AuthUser) => {
    const authenticatedUser = requireAuthentication(user);
    const database = getDatabase();

    const organizationScope = getOrganizationScope(authenticatedUser);

    const employees = database.employees.filter((employee) =>
        organizationScope
            ? employee.organizationId === organizationScope
            : true
    );

    const organizations = database.organizations.filter((organization) =>
        organizationScope
            ? organization.id === organizationScope
            : true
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
        totalOrganizations: organizations.length,
        recentEmployees,
    };
};
