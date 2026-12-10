export interface Organization {
    id: string;
    name: string;
    slug: string;
    email: string;
    industry: string;
    location: string;
    status: "ACTIVE" | "INACTIVE";
    employeeCount: number;
    createdAt: string;
    updatedAt: string;
}


export type CreateOrganizationInput = Pick<
    Organization,
    | "name"
    | "slug"
    | "email"
    | "industry"
    | "location"
    | "status"
>;

export type UpdateOrganizationInput = Partial<
    Pick<
        Organization,
        | "name"
        | "slug"
        | "email"
        | "industry"
        | "location"
        | "status"
    >
>;
