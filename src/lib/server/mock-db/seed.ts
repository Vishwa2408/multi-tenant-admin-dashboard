import "server-only";

import type { Organization } from "@/types/organization";
import type { AuthUser } from "@/types/auth";

export const organizations: Organization[] = [
    {
        id: "org_001",
        name: "Northstar Digital Labs",
        slug: "northstar-digital",
        email: "contact@northstar.yopmail.com",
        industry: "Information Technology",
        location: "Ahmedabad, India",
        status: "ACTIVE",
        employeeCount: 0,
        createdAt: "2026-01-01T10:00:00.000Z",
        updatedAt: "2026-01-01T10:00:00.000Z",
    },
    {
        id: "org_002",
        name: "Meridian Business Systems",
        slug: "meridian-business",
        email: "contact@meridian.yopmail.com",
        industry: "Business Consulting",
        location: "London, United Kingdom",
        status: "ACTIVE",
        employeeCount: 0,
        createdAt: "2026-01-05T10:00:00.000Z",
        updatedAt: "2026-01-05T10:00:00.000Z",
    },
];

export const users: AuthUser[] = [
    {
        id: "user_001",
        name: "Aarav Mehta",
        email: "aarav.mehta@yopmail.com",
        role: "SUPER_ADMIN",
        organizationId: null,
    },
    {
        id: "user_002",
        name: "Olivia Bennett",
        email: "olivia.bennett@yopmail.com",
        role: "ORG_ADMIN",
        organizationId: "org_001",
    },
    {
        id: "user_003",
        name: "Riya Shah",
        email: "riya.shah@yopmail.com",
        role: "VIEWER",
        organizationId: "org_001",
    },
    {
        id: "user_004",
        name: "Daniel Kim",
        email: "daniel.kim@yopmail.com",
        role: "ORG_ADMIN",
        organizationId: "org_002",
    },
    {
        id: "user_005",
        name: "Sofia Martinez",
        email: "sofia.martinez@yopmail.com",
        role: "VIEWER",
        organizationId: "org_002",
    },
];
