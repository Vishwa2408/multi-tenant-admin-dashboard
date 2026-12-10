import "server-only";

import { randomUUID } from "node:crypto";
import type { AuthUser } from "@/types/auth";
import type {
    Organization,
    CreateOrganizationInput,
    UpdateOrganizationInput,
} from "@/types/organization";

import { getDatabase } from "@/lib/server/mock-db/database";
import {
    requireAuthentication,
    requireOrganizationAccess,
    requireRole,
} from "@/lib/permissions/authorization";

export class OrganizationServiceError extends Error {
    statusCode: number;
    code: string;

    constructor(message: string, statusCode: number, code: string) {
        super(message);
        this.name = "OrganizationServiceError";
        this.statusCode = statusCode;
        this.code = code;
    }
}

// 1. List organizations available to the authenticated user.
export const listOrganizations = (
    user: AuthUser | null
): Organization[] => {
    const authenticatedUser = requireAuthentication(user);

    const database = getDatabase();

    // Super Admin can view every organization.
    if (authenticatedUser.role === "SUPER_ADMIN") {
        return database.organizations;
    }

    // Other users can view only their assigned organization.
    if (!authenticatedUser.organizationId) {
        throw new OrganizationServiceError(
            "Your account is not assigned to an organization.",
            403,
            "ORGANIZATION_NOT_ASSIGNED"
        );
    }

    return database.organizations.filter(
        (organization) =>
            organization.id === authenticatedUser.organizationId
    );
};

// 2. Get one organization by ID.
export const getOrganizationById = (
    user: AuthUser | null,
    organizationId: string
): Organization => {
    const authenticatedUser = requireAuthentication(user);

    if (!organizationId?.trim()) {
        throw new OrganizationServiceError(
            "Organization ID is required.",
            400,
            "ORGANIZATION_ID_REQUIRED"
        );
    }

    const database = getDatabase();

    const organization = database.organizations.find(
        (item) => item.id === organizationId
    );

    if (!organization) {
        throw new OrganizationServiceError(
            "Organization not found.",
            404,
            "ORGANIZATION_NOT_FOUND"
        );
    }

    // Check whether the user can access this organization.
    requireOrganizationAccess(
        authenticatedUser,
        organization.id
    );

    return organization;
};


export const createOrganization = (
    user: AuthUser | null,
    input: CreateOrganizationInput
): Organization => {
    // 1. Only Super Admin can create organizations.
    requireRole(user, ["SUPER_ADMIN"]);

    const database = getDatabase();

    // 2. Normalize input.
    const name = input.name?.trim();
    const slug = input.slug?.trim().toLowerCase();
    const email = input.email?.trim().toLowerCase();
    const industry = input.industry?.trim();
    const location = input.location?.trim();

    if (!name || !slug || !email || !industry || !location) {
        throw new OrganizationServiceError(
            "All required organization fields must be provided.",
            400,
            "REQUIRED_FIELDS_MISSING"
        );
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        throw new OrganizationServiceError(
            "Slug must contain lowercase letters, numbers and hyphens only.",
            400,
            "INVALID_SLUG"
        );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new OrganizationServiceError(
            "Please provide a valid organization email.",
            400,
            "INVALID_EMAIL"
        );
    }

    // 3. Check for duplicate name, slug or email.
    const duplicate = database.organizations.some(
        (organization) =>
            organization.name.toLowerCase() === name.toLowerCase() ||
            organization.slug.toLowerCase() === slug ||
            organization.email.toLowerCase() === email
    );

    if (duplicate) {
        throw new OrganizationServiceError(
            "An organization with this name, slug or email already exists.",
            409,
            "DUPLICATE_ORGANIZATION"
        );
    }

    // 4. Generate backend-controlled fields.
    const now = new Date().toISOString();

    const organization: Organization = {
        id: `org_${randomUUID()}`,
        name,
        slug,
        email,
        industry,
        location,
        status: input.status,
        employeeCount: 0,
        createdAt: now,
        updatedAt: now,
    };

    // 5. Save the organization.
    database.organizations.push(organization);

    return organization;
};


export const updateOrganization = (
    user: AuthUser | null,
    organizationId: string,
    input: UpdateOrganizationInput
): Organization => {
    // 1. Only Super Admin can update organizations.
    requireRole(user, ["SUPER_ADMIN"]);

    if (!organizationId?.trim()) {
        throw new OrganizationServiceError(
            "Organization ID is required.",
            400,
            "ORGANIZATION_ID_REQUIRED"
        );
    }

    const database = getDatabase();

    // 2. Find the organization.
    const organizationIndex = database.organizations.findIndex(
        (organization) => organization.id === organizationId
    );

    if (organizationIndex === -1) {
        throw new OrganizationServiceError(
            "Organization not found.",
            404,
            "ORGANIZATION_NOT_FOUND"
        );
    }

    const existingOrganization =
        database.organizations[organizationIndex];

    // 3. Normalize supplied fields.
    const normalizedUpdates: UpdateOrganizationInput = {
        ...input,
        ...(input.name !== undefined && {
            name: input.name.trim(),
        }),
        ...(input.slug !== undefined && {
            slug: input.slug.trim().toLowerCase(),
        }),
        ...(input.email !== undefined && {
            email: input.email.trim().toLowerCase(),
        }),
        ...(input.industry !== undefined && {
            industry: input.industry.trim(),
        }),
        ...(input.location !== undefined && {
            location: input.location.trim(),
        }),
    };

    // 4. Reject empty updates.
    if (Object.keys(normalizedUpdates).length === 0) {
        throw new OrganizationServiceError(
            "At least one field must be updated.",
            400,
            "EMPTY_UPDATE"
        );
    }

    const textFields = [
        normalizedUpdates.name,
        normalizedUpdates.slug,
        normalizedUpdates.email,
        normalizedUpdates.industry,
        normalizedUpdates.location,
    ];

    if (textFields.some((value) => value !== undefined && !value)) {
        throw new OrganizationServiceError(
            "Organization fields cannot be empty.",
            400,
            "INVALID_FIELD_VALUE"
        );
    }

    // 5. Validate slug and email when supplied.
    if (
        normalizedUpdates.slug !== undefined &&
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedUpdates.slug)
    ) {
        throw new OrganizationServiceError(
            "Invalid organization slug.",
            400,
            "INVALID_SLUG"
        );
    }

    if (
        normalizedUpdates.email !== undefined &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedUpdates.email)
    ) {
        throw new OrganizationServiceError(
            "Please provide a valid organization email.",
            400,
            "INVALID_EMAIL"
        );
    }

    // 6. Check uniqueness, excluding the current organization.
    const duplicate = database.organizations.some(
        (organization) =>
            organization.id !== organizationId &&
            (
                (normalizedUpdates.name !== undefined &&
                    organization.name.toLowerCase() ===
                    normalizedUpdates.name.toLowerCase()) ||
                (normalizedUpdates.slug !== undefined &&
                    organization.slug.toLowerCase() ===
                    normalizedUpdates.slug) ||
                (normalizedUpdates.email !== undefined &&
                    organization.email.toLowerCase() ===
                    normalizedUpdates.email)
            )
    );

    if (duplicate) {
        throw new OrganizationServiceError(
            "Another organization already uses this name, slug or email.",
            409,
            "DUPLICATE_ORGANIZATION"
        );
    }

    // 7. Save the updated organization.
    const updatedOrganization: Organization = {
        ...existingOrganization,
        ...normalizedUpdates,
        updatedAt: new Date().toISOString(),
    };

    database.organizations[organizationIndex] = updatedOrganization;

    return updatedOrganization;
};
