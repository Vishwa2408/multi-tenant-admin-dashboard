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

const isValidStatus = (
    status: unknown
): status is Organization["status"] => {
    return status === "ACTIVE" || status === "INACTIVE";
};

const isValidEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const isValidSlug = (slug: string): boolean => {
    return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
};

// List organizations available to the authenticated user.
export const listOrganizations = (
    user: AuthUser | null
): Organization[] => {
    const authenticatedUser = requireAuthentication(user);
    const database = getDatabase();

    if (authenticatedUser.role === "SUPER_ADMIN") {
        return database.organizations;
    }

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

// Get one organization by ID.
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

    // Check tenant access before looking up the record.
    if (authenticatedUser.role !== "SUPER_ADMIN") {
        requireOrganizationAccess(
            authenticatedUser,
            organizationId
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

    return organization;
};

// Create an organization. Super Admin only.
export const createOrganization = (
    user: AuthUser | null,
    input: CreateOrganizationInput
): Organization => {
    requireRole(user, ["SUPER_ADMIN"]);

    if (!input || typeof input !== "object") {
        throw new OrganizationServiceError(
            "Invalid organization data.",
            400,
            "INVALID_REQUEST_BODY"
        );
    }

    const database = getDatabase();

    const name = typeof input.name === "string"
        ? input.name.trim()
        : "";

    const slug = typeof input.slug === "string"
        ? input.slug.trim().toLowerCase()
        : "";

    const email = typeof input.email === "string"
        ? input.email.trim().toLowerCase()
        : "";

    const industry = typeof input.industry === "string"
        ? input.industry.trim()
        : "";

    const location = typeof input.location === "string"
        ? input.location.trim()
        : "";

    if (!name || !slug || !email || !industry || !location) {
        throw new OrganizationServiceError(
            "All required organization fields must be provided.",
            400,
            "REQUIRED_FIELDS_MISSING"
        );
    }

    if (!isValidSlug(slug)) {
        throw new OrganizationServiceError(
            "Slug must contain lowercase letters, numbers and hyphens only.",
            400,
            "INVALID_SLUG"
        );
    }

    if (!isValidEmail(email)) {
        throw new OrganizationServiceError(
            "Please provide a valid organization email.",
            400,
            "INVALID_EMAIL"
        );
    }

    if (!isValidStatus(input.status)) {
        throw new OrganizationServiceError(
            "Status must be ACTIVE or INACTIVE.",
            400,
            "INVALID_STATUS"
        );
    }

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

    database.organizations.push(organization);

    return organization;
};

// Update an organization. Super Admin only.
export const updateOrganization = (
    user: AuthUser | null,
    organizationId: string,
    input: UpdateOrganizationInput
): Organization => {
    requireRole(user, ["SUPER_ADMIN"]);

    if (!organizationId?.trim()) {
        throw new OrganizationServiceError(
            "Organization ID is required.",
            400,
            "ORGANIZATION_ID_REQUIRED"
        );
    }

    if (!input || typeof input !== "object" || Array.isArray(input)) {
        throw new OrganizationServiceError(
            "Invalid organization update data.",
            400,
            "INVALID_REQUEST_BODY"
        );
    }

    const allowedFields = [
        "name",
        "slug",
        "email",
        "industry",
        "location",
        "status",
    ] as const;

    const inputFields = Object.keys(input);

    if (inputFields.some(
        (field) => !allowedFields.includes(
            field as (typeof allowedFields)[number]
        )
    )) {
        throw new OrganizationServiceError(
            "One or more fields cannot be updated.",
            400,
            "INVALID_UPDATE_FIELD"
        );
    }

    if (inputFields.length === 0) {
        throw new OrganizationServiceError(
            "At least one field must be updated.",
            400,
            "EMPTY_UPDATE"
        );
    }

    const database = getDatabase();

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

    // Validate field types and normalize only allowed fields.
    const normalizedUpdates: UpdateOrganizationInput = {};

    for (const field of allowedFields) {
        const value = input[field];

        if (value === undefined) {
            continue;
        }

        if (field === "status") {
            if (!isValidStatus(value)) {
                throw new OrganizationServiceError(
                    "Status must be ACTIVE or INACTIVE.",
                    400,
                    "INVALID_STATUS"
                );
            }

            normalizedUpdates.status = value;
            continue;
        }

        if (typeof value !== "string") {
            throw new OrganizationServiceError(
                `${field} must be a string.`,
                400,
                "INVALID_FIELD_VALUE"
            );
        }

        const normalizedValue = field === "slug" || field === "email"
            ? value.trim().toLowerCase()
            : value.trim();

        if (!normalizedValue) {
            throw new OrganizationServiceError(
                "Organization fields cannot be empty.",
                400,
                "INVALID_FIELD_VALUE"
            );
        }

        normalizedUpdates[field] = normalizedValue;
    }

    if (Object.keys(normalizedUpdates).length === 0) {
        throw new OrganizationServiceError(
            "At least one valid field must be updated.",
            400,
            "EMPTY_UPDATE"
        );
    }

    if (
        normalizedUpdates.slug !== undefined &&
        !isValidSlug(normalizedUpdates.slug)
    ) {
        throw new OrganizationServiceError(
            "Invalid organization slug.",
            400,
            "INVALID_SLUG"
        );
    }

    if (
        normalizedUpdates.email !== undefined &&
        !isValidEmail(normalizedUpdates.email)
    ) {
        throw new OrganizationServiceError(
            "Please provide a valid organization email.",
            400,
            "INVALID_EMAIL"
        );
    }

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

    const updatedOrganization: Organization = {
        ...existingOrganization,
        ...normalizedUpdates,
        updatedAt: new Date().toISOString(),
    };

    database.organizations[organizationIndex] = updatedOrganization;

    return updatedOrganization;
};
