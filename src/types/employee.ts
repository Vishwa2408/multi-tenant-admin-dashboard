export type EmployeeRole = "ORG_ADMIN" | "VIEWER";

export type EmployeeStatus = "ACTIVE" | "INACTIVE" | "ON_LEAVE";

export interface Employee {
    id: string;
    organizationId: string;
    firstName: string;
    lastName: string;
    email: string;
    department: string;
    designation: string;
    role: EmployeeRole;
    status: EmployeeStatus;
    joiningDate: string;
    createdAt: string;
    updatedAt: string;
    version: number;
}

export type EmployeeSortField =
    | "firstName"
    | "lastName"
    | "email"
    | "department"
    | "designation"
    | "role"
    | "status"
    | "joiningDate"
    | "createdAt";


export interface EmployeeListParams {
    page?: number;
    limit?: number;
    search?: string;
    organizationId?: string;
    department?: string;
    role?: EmployeeRole;
    status?: EmployeeStatus;
    sortBy?: EmployeeSortField;
    sortOrder?: "asc" | "desc";
}

export interface EmployeeListResult {
    data: Employee[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export type CreateEmployeeInput = Pick<
    Employee,
    | "firstName"
    | "lastName"
    | "email"
    | "department"
    | "designation"
    | "role"
    | "status"
    | "joiningDate"
> & {
    organizationId?: string;
};

export type UpdateEmployeeInput = Partial<
    Pick<
        Employee,
        | "firstName"
        | "lastName"
        | "email"
        | "department"
        | "designation"
        | "role"
        | "status"
        | "joiningDate"
    >
> & {
    expectedVersion: number;
};