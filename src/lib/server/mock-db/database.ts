import "server-only";

import type { Employee } from "@/types/employee";
import type { AuthUser } from "@/types/auth";
import type { Organization } from "@/types/organization";
import type { ImportJob } from "@/features/imports/types/import";

import { organizations as organizationSeed, users as userSeed } from "./seed";
import { generateEmployees } from "./employee-generator";

interface MockDatabase {
    organizations: Organization[];
    users: AuthUser[];
    employees: Employee[];
    imports: Map<string, ImportJob>;
}

const createDatabase = (): MockDatabase => {
    // Generate 5,000 employees for each organization.
    const employees: Employee[] = [
        ...generateEmployees("org_001", 5000, 1),
        ...generateEmployees("org_002", 5000, 5001),
    ];

    // Calculate employee counts for each organization.
    const organizations = organizationSeed.map((organization) => ({
        ...organization,
        employeeCount: employees.filter(
            (employee) => employee.organizationId === organization.id
        ).length,
    }));

    return {
        organizations: [...organizations],
        users: [...userSeed],
        employees,
        imports: new Map<string, ImportJob>(),
    };
};

// Preserve the database during Next.js development hot reloads.
declare global {
    var multiTenantMockDatabase: MockDatabase | undefined;
}

export const getDatabase = (): MockDatabase => {
    if (!globalThis.multiTenantMockDatabase) {
        globalThis.multiTenantMockDatabase = createDatabase();
    }

    // Keep compatibility if the global database was initialized
    // before the imports feature was added.
    if (!globalThis.multiTenantMockDatabase.imports) {
        globalThis.multiTenantMockDatabase.imports = new Map<
            string,
            ImportJob
        >();
    }

    return globalThis.multiTenantMockDatabase;
};