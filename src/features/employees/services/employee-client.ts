
import { apiRequest } from "@/lib/api/client";

import type {
    Employee,
    EmployeeListParams,
    EmployeeListResult,
    CreateEmployeeInput,
    UpdateEmployeeInput,
} from "@/types/employee";

// Fetch employees with pagination, filters and sorting.
export const getEmployees = (
    params: EmployeeListParams,
    signal?: AbortSignal
): Promise<EmployeeListResult> => {
    return apiRequest<EmployeeListResult>("/employees", {
        method: "GET",
        params,
        signal,
    });
};

// Fetch one employee.
export const getEmployee = (
    employeeId: string,
    signal?: AbortSignal
): Promise<Employee> => {
    return apiRequest<Employee>(
        `/employees/${encodeURIComponent(employeeId)}`,
        {
            method: "GET",
            signal,
        }
    );
};

// Create an employee.
export const createEmployee = (
    input: CreateEmployeeInput
): Promise<Employee> => {
    return apiRequest<Employee>("/employees", {
        method: "POST",
        data: input,
    });
};

// Update an employee.
export const updateEmployee = (
    employeeId: string,
    input: UpdateEmployeeInput
): Promise<Employee> => {
    return apiRequest<Employee>(
        `/employees/${encodeURIComponent(employeeId)}`,
        {
            method: "PATCH",
            data: input,
        }
    );
};

// Delete one employee.
export const deleteEmployee = (
    employeeId: string
): Promise<null> => {
    return apiRequest<null>(
        `/employees/${encodeURIComponent(employeeId)}`,
        {
            method: "DELETE",
        }
    );
};

// Delete multiple employees.
export interface BulkDeleteResult {
    deletedCount: number;
    deletedIds: string[];
}

export const bulkDeleteEmployees = (
    employeeIds: string[]
): Promise<BulkDeleteResult> => {
    return apiRequest<BulkDeleteResult>(
        "/employees/bulk-delete",
        {
            method: "POST",
            data: { employeeIds },
        }
    );
};