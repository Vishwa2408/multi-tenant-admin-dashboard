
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
    Employee,
    EmployeeListParams,
    EmployeeListResult,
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
        queryFn: ({ signal }) => getEmployees(params, signal),
        placeholderData: (previousData) => previousData,
        enabled,
    });
};

// Fetch a single employee.
export const useEmployee = (employeeId: string) => {
    return useQuery({
        queryKey: employeeKeys.detail(employeeId),
        queryFn: ({ signal }) => getEmployee(employeeId, signal),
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

// Update employee with optimistic updates and rollback.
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

        onMutate: async ({ employeeId, input }) => {
            const detailKey = employeeKeys.detail(employeeId);

            // Prevent ongoing requests from overwriting optimistic data.
            await Promise.all([
                queryClient.cancelQueries({
                    queryKey: detailKey,
                }),
                queryClient.cancelQueries({
                    queryKey: employeeKeys.lists(),
                }),
            ]);

            // Save previous cache values for rollback.
            const previousEmployee =
                queryClient.getQueryData<Employee>(detailKey);

            const previousLists =
                queryClient.getQueriesData<EmployeeListResult>({
                    queryKey: employeeKeys.lists(),
                });

            const { expectedVersion: _version, ...updates } = input;

            // Optimistically update employee details.
            if (previousEmployee) {
                queryClient.setQueryData<Employee>(
                    detailKey,
                    {
                        ...previousEmployee,
                        ...updates,
                        version: previousEmployee.version + 1,
                        updatedAt: new Date().toISOString(),
                    }
                );
            }

            // Optimistically update employee records in cached lists.
            queryClient.setQueriesData<EmployeeListResult>(
                {
                    queryKey: employeeKeys.lists(),
                },
                (previousData) => {
                    if (!previousData) {
                        return previousData;
                    }

                    return {
                        ...previousData,
                        data: previousData.data.map((employee) =>
                            employee.id === employeeId
                                ? {
                                    ...employee,
                                    ...updates,
                                    version: employee.version + 1,
                                    updatedAt: new Date().toISOString(),
                                }
                                : employee
                        ),
                    };
                }
            );

            return {
                previousEmployee,
                previousLists,
            };
        },

        onError: (_error, variables, context) => {
            // Restore employee details after a failed update.
            if (context?.previousEmployee) {
                queryClient.setQueryData(
                    employeeKeys.detail(variables.employeeId),
                    context.previousEmployee
                );
            }

            // Restore all previous employee list caches.
            context?.previousLists.forEach(
                ([queryKey, previousData]) => {
                    queryClient.setQueryData(
                        queryKey,
                        previousData
                    );
                }
            );
        },

        onSuccess: async (employee) => {
            queryClient.setQueryData(
                employeeKeys.detail(employee.id),
                employee
            );
        },

        onSettled: async (_data, _error, variables) => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: employeeKeys.detail(
                        variables.employeeId
                    ),
                }),
                queryClient.invalidateQueries({
                    queryKey: employeeKeys.lists(),
                }),
            ]);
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
