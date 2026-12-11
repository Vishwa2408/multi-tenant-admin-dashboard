
"use client";

import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import {
    getEmployees,
    getEmployee,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    bulkDeleteEmployees,
} from "@/features/employees/services/employee-client";

import type {
    EmployeeListParams,
    CreateEmployeeInput,
    UpdateEmployeeInput,
} from "@/types/employee";

// Centralized query keys.
export const employeeKeys = {
    all: ["employees"] as const,

    lists: () => [...employeeKeys.all, "list"] as const,

    list: (params: EmployeeListParams) =>
        [...employeeKeys.lists(), params] as const,

    details: () => [...employeeKeys.all, "detail"] as const,

    detail: (employeeId: string) =>
        [...employeeKeys.details(), employeeId] as const,
};

// Fetch employee list.
export const useEmployees = (
    params: EmployeeListParams,
    enabled = true
) => {
    return useQuery({
        queryKey: employeeKeys.list(params),

        queryFn: ({ signal }) =>
            getEmployees(params, signal),

        placeholderData: (previousData) => previousData,

        enabled,
    });
};

// Fetch a single employee.
export const useEmployee = (employeeId: string) => {
    return useQuery({
        queryKey: employeeKeys.detail(employeeId),

        queryFn: ({ signal }) =>
            getEmployee(employeeId, signal),

        enabled: Boolean(employeeId),
    });
};

// Create employee.
export const useCreateEmployee = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input: CreateEmployeeInput) =>
            createEmployee(input),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: employeeKeys.all,
            });
        },
    });
};

// Update employee.
export const useUpdateEmployee = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            employeeId,
            input,
        }: {
            employeeId: string;
            input: UpdateEmployeeInput;
        }) => updateEmployee(employeeId, input),

        onSuccess: async (employee) => {
            queryClient.setQueryData(
                employeeKeys.detail(employee.id),
                employee
            );

            await queryClient.invalidateQueries({
                queryKey: employeeKeys.lists(),
            });
        },
    });
};

// Delete one employee.
export const useDeleteEmployee = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (employeeId: string) =>
            deleteEmployee(employeeId),

        onSuccess: async (_, employeeId) => {
            queryClient.removeQueries({
                queryKey: employeeKeys.detail(employeeId),
            });

            await queryClient.invalidateQueries({
                queryKey: employeeKeys.lists(),
            });
        },
    });
};

// Bulk delete employees.
export const useBulkDeleteEmployees = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (employeeIds: string[]) =>
            bulkDeleteEmployees(employeeIds),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: employeeKeys.all,
            });
        },
    });
};
