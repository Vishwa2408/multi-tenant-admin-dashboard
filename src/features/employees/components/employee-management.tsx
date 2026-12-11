"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import {
    usePathname,
    useRouter,
    useSearchParams,
} from "next/navigation";

import {
    Plus,
    RefreshCw,
    Trash2,
    Users,
    X,
} from "lucide-react";

import {
    useEmployees,
    useBulkDeleteEmployees,
    useDeleteEmployee,
} from "@/features/employees/hooks/employee-queries";

import type {
    Employee,
    EmployeeListParams,
    EmployeeRole,
    EmployeeSortField,
    EmployeeStatus,
} from "@/types/employee";

import type { Organization } from "@/types/organization";

import { useOrganizations } from "@/features/organizations/services/hooks/organization-queries";
import { useAuthStore } from "@/store/auth-store";

import EmployeeTable from "./employee-table";
import EmployeeForm from "./employee-form";
import { EmployeeStats } from "./employee-stats";
import { EmployeeFilters } from "./employee-filters";

import { Pagination } from "@/components/common/pagination";
import { TableSkeleton } from "@/components/common/table-skeleton";
import { EmptyState } from "@/components/common/empty-state";

const PAGE_SIZE = 10;
const DEBOUNCE_DELAY = 400;

const SORT_FIELDS: EmployeeSortField[] = [
    "firstName",
    "lastName",
    "email",
    "department",
    "designation",
    "role",
    "status",
    "joiningDate",
    "createdAt",
];

const EMPLOYEE_ROLES: EmployeeRole[] = [
    "ORG_ADMIN",
    "VIEWER",
];

const EMPLOYEE_STATUSES: EmployeeStatus[] = [
    "ACTIVE",
    "INACTIVE",
    "ON_LEAVE",
];

const isValidRole = (
    value: string | null
): value is EmployeeRole => {
    return EMPLOYEE_ROLES.includes(value as EmployeeRole);
};

const isValidStatus = (
    value: string | null
): value is EmployeeStatus => {
    return EMPLOYEE_STATUSES.includes(value as EmployeeStatus);
};

const isValidSortField = (
    value: string | null
): value is EmployeeSortField => {
    return SORT_FIELDS.includes(value as EmployeeSortField);
};

const getRoleFromParams = (
    value: string | null
): EmployeeRole | "" => {
    return isValidRole(value) ? value : "";
};

const getStatusFromParams = (
    value: string | null
): EmployeeStatus | "" => {
    return isValidStatus(value) ? value : "";
};

const getSortFieldFromParams = (
    value: string | null
): EmployeeSortField => {
    return isValidSortField(value) ? value : "createdAt";
};

const EmployeeManagement = () => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const user = useAuthStore((state) => state.user);

    const activeOrganizationId = useAuthStore(
        (state) => state.activeOrganizationId
    );

    const setActiveOrganization = useAuthStore(
        (state) => state.setActiveOrganization
    );
    const isSuperAdmin = user?.role === "SUPER_ADMIN";

    const canManageEmployees =
        isSuperAdmin || user?.role === "ORG_ADMIN";

    // URL-based filters and pagination.
    const pageParam = Number(searchParams.get("page"));

    const initialPage =
        Number.isInteger(pageParam) && pageParam > 0
            ? pageParam
            : 1;

    const [page, setPage] = useState(initialPage);

    const [searchInput, setSearchInput] = useState(
        searchParams.get("search") ?? ""
    );

    const [debouncedSearch, setDebouncedSearch] = useState(
        searchParams.get("search") ?? ""
    );

    const [department, setDepartment] = useState(
        searchParams.get("department") ?? ""
    );

    const [role, setRole] = useState<EmployeeRole | "">(
        () => getRoleFromParams(searchParams.get("role"))
    );

    const [status, setStatus] = useState<EmployeeStatus | "">(
        () => getStatusFromParams(searchParams.get("status"))
    );

    // const [organizationId, setOrganizationId] = useState(
    //     () =>
    //         isSuperAdmin
    //             ? searchParams.get("organizationId") ?? ""
    //             : ""
    // );

    const organizationId = isSuperAdmin
        ? activeOrganizationId ?? ""
        : "";

    const [sortBy, setSortBy] = useState<EmployeeSortField>(
        () => getSortFieldFromParams(searchParams.get("sortBy"))
    );

    const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
        searchParams.get("sortOrder") === "asc" ? "asc" : "desc"
    );

    // Selection is associated with the current list query.
    // Changing page, filters, search, or sorting automatically
    // makes the previous selection inactive.
    const selectionKey = JSON.stringify([
        page,
        debouncedSearch,
        department,
        role,
        status,
        organizationId,
        sortBy,
        sortOrder,
    ]);

    const [selection, setSelection] = useState<{
        key: string;
        ids: string[];
    }>({
        key: selectionKey,
        ids: [],
    });

    const selectedIds =
        selection.key === selectionKey ? selection.ids : [];

    const [actionMessage, setActionMessage] = useState("");

    const [isFormOpen, setIsFormOpen] = useState(false);

    const [editingEmployee, setEditingEmployee] =
        useState<Employee | null>(null);

    const previousSearchRef = useRef(searchParams.toString());

    // Fetch organizations only for Super Admin.
    const {
        data: organizations = [],
    } = useOrganizations(
        isSuperAdmin ? user?.id : undefined
    );

    const organizationOptions = useMemo(
        () =>
            organizations.map((organization: Organization) => ({
                id: organization.id,
                name: organization.name,
            })),
        [organizations]
    );

    // Debounce search input.
    useEffect(() => {
        const timeout = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, DEBOUNCE_DELAY);

        return () => clearTimeout(timeout);
    }, [searchInput]);

    // Keep local state synchronized with browser navigation.
    useEffect(() => {
        const currentParams = searchParams.toString();

        if (previousSearchRef.current === currentParams) {
            return;
        }

        previousSearchRef.current = currentParams;

        const params = new URLSearchParams(currentParams);
        const nextPage = Number(params.get("page"));

        setPage(
            Number.isInteger(nextPage) && nextPage > 0
                ? nextPage
                : 1
        );

        setSearchInput(params.get("search") ?? "");
        setDebouncedSearch(params.get("search") ?? "");
        setDepartment(params.get("department") ?? "");
        setRole(getRoleFromParams(params.get("role")));
        setStatus(getStatusFromParams(params.get("status")));

        if (isSuperAdmin) {
            setActiveOrganization(
                params.get("organizationId") || null
            );
        }

        setSortBy(getSortFieldFromParams(params.get("sortBy")));

        setSortOrder(
            params.get("sortOrder") === "asc" ? "asc" : "desc"
        );
    }, [searchParams, isSuperAdmin, setActiveOrganization]);

    // Query parameters for the employee API.
    const queryParams: EmployeeListParams = useMemo(
        () => ({
            page,
            limit: PAGE_SIZE,
            search: debouncedSearch || undefined,
            department: department || undefined,
            role: role || undefined,
            status: status || undefined,

            // Organization filtering is available only to Super Admin.
            organizationId:
                isSuperAdmin && organizationId
                    ? organizationId
                    : undefined,

            sortBy,
            sortOrder,
        }),
        [
            page,
            debouncedSearch,
            department,
            role,
            status,
            organizationId,
            sortBy,
            sortOrder,
            isSuperAdmin,
        ]
    );

    const {
        data: employeesData,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useEmployees(queryParams);

    const deleteMutation = useDeleteEmployee();
    const bulkDeleteMutation = useBulkDeleteEmployees();

    const employees = employeesData?.data ?? [];
    const pagination = employeesData?.pagination;

    const totalEmployees = pagination?.total ?? 0;
    const totalPages = pagination?.totalPages ?? 1;

    // Synchronize filters with the URL.
    useEffect(() => {
        const params = new URLSearchParams();

        if (page > 1) {
            params.set("page", String(page));
        }

        if (debouncedSearch) {
            params.set("search", debouncedSearch);
        }

        if (department) {
            params.set("department", department);
        }

        if (role) {
            params.set("role", role);
        }

        if (status) {
            params.set("status", status);
        }

        if (isSuperAdmin && organizationId) {
            params.set("organizationId", organizationId);
        }

        if (sortBy !== "createdAt") {
            params.set("sortBy", sortBy);
        }

        if (sortOrder !== "desc") {
            params.set("sortOrder", sortOrder);
        }

        const nextQuery = params.toString();
        const currentQuery = searchParams.toString();

        if (nextQuery !== currentQuery) {
            previousSearchRef.current = nextQuery;

            router.replace(
                nextQuery ? `${pathname}?${nextQuery}` : pathname,
                { scroll: false }
            );
        }
    }, [
        page,
        debouncedSearch,
        department,
        role,
        status,
        organizationId,
        sortBy,
        sortOrder,
        isSuperAdmin,
        pathname,
        router,
        searchParams,
    ]);

    const handleSearchChange = (value: string) => {
        setSearchInput(value);
    };

    const handleDepartmentChange = (value: string) => {
        setDepartment(value);
        setPage(1);
    };

    const handleRoleChange = (value: EmployeeRole | "") => {
        setRole(value);
        setPage(1);
    };

    const handleStatusChange = (value: EmployeeStatus | "") => {
        setStatus(value);
        setPage(1);
    };

    const handleOrganizationChange = (value: string) => {
        if (!isSuperAdmin) return;

        setActiveOrganization(value || null);
        setPage(1);

        setSelection({
            key: "",
            ids: [],
        });
    };

    const handleSort = (field: EmployeeSortField) => {
        if (sortBy === field) {
            setSortOrder((current) =>
                current === "asc" ? "desc" : "asc"
            );
        } else {
            setSortBy(field);
            setSortOrder("asc");
        }

        setPage(1);
    };

    const handleResetFilters = () => {
        setSearchInput("");
        setDebouncedSearch("");
        setDepartment("");
        setRole("");
        setStatus("");
        setSortBy("createdAt");
        setSortOrder("desc");
        setPage(1);

        setSelection({
            key: selectionKey,
            ids: [],
        });

        if (isSuperAdmin) {
            setActiveOrganization(null);
        }
    };

    // Employee selection.
    const handleSelectEmployee = (employeeId: string) => {
        setSelection((current) => {
            const currentIds =
                current.key === selectionKey ? current.ids : [];

            const nextIds = currentIds.includes(employeeId)
                ? currentIds.filter((id) => id !== employeeId)
                : [...currentIds, employeeId];

            return {
                key: selectionKey,
                ids: nextIds,
            };
        });
    };

    const handleSelectAll = (checked: boolean) => {
        setSelection({
            key: selectionKey,
            ids: checked
                ? employees.map((employee) => employee.id)
                : [],
        });
    };

    // Employee form modal.
    const handleAddEmployee = () => {
        setEditingEmployee(null);
        setIsFormOpen(true);
    };

    const handleEdit = (employee: Employee) => {
        setEditingEmployee(employee);
        setIsFormOpen(true);
    };

    const handleCloseForm = () => {
        setIsFormOpen(false);
        setEditingEmployee(null);
    };

    const handleFormSuccess = (employee: Employee) => {
        const wasEditing = Boolean(editingEmployee);

        setIsFormOpen(false);
        setEditingEmployee(null);

        setActionMessage(
            wasEditing
                ? `${employee.firstName} ${employee.lastName} updated successfully.`
                : `${employee.firstName} ${employee.lastName} created successfully.`
        );

        setSelection({
            key: selectionKey,
            ids: [],
        });

        setPage(1);
    };

    // Delete one employee.
    const handleDelete = async (employee: Employee) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete ${employee.firstName} ${employee.lastName}?`
        );

        if (!confirmed) return;

        setActionMessage("");

        try {
            await deleteMutation.mutateAsync(employee.id);

            setActionMessage(
                `${employee.firstName} ${employee.lastName} deleted successfully.`
            );

            setSelection({
                key: selectionKey,
                ids: [],
            });

            if (employees.length === 1 && page > 1) {
                setPage((current) => current - 1);
            }
        } catch {
            setActionMessage(
                "Unable to delete employee. Please try again."
            );
        }
    };

    // Bulk delete selected employees.
    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete ${selectedIds.length} selected employee(s)?`
        );

        if (!confirmed) return;

        const selectedCount = selectedIds.length;

        setActionMessage("");

        try {
            await bulkDeleteMutation.mutateAsync(selectedIds);

            setActionMessage(
                `${selectedCount} employee(s) deleted successfully.`
            );

            setSelection({
                key: selectionKey,
                ids: [],
            });

            if (employees.length === selectedCount && page > 1) {
                setPage((current) => current - 1);
            }
        } catch {
            setActionMessage(
                "Unable to delete selected employees. Please try again."
            );
        }
    };

    const handleRefresh = () => {
        setActionMessage("");
        refetch();
    };

    const isMutating =
        deleteMutation.isPending || bulkDeleteMutation.isPending;

    const hasActiveFilters = Boolean(
        searchInput ||
        department ||
        role ||
        status ||
        (isSuperAdmin && organizationId)
    );

    return (
        <div className="space-y-6">
            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="flex items-center gap-2">
                        <Users className="h-6 w-6 text-indigo-600" />

                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                            Employee Management
                        </h1>
                    </div>

                    <p className="mt-1 text-sm text-slate-500">
                        Manage employees, roles, and access across your organization.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={isFetching}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <RefreshCw
                            size={16}
                            className={isFetching ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>

                    {canManageEmployees && (
                        <button
                            type="button"
                            onClick={handleAddEmployee}
                            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                        >
                            <Plus size={17} />
                            Add Employee
                        </button>
                    )}
                </div>
            </div>

            {/* Employee statistics */}
            <EmployeeStats
                totalEmployees={employeesData?.pagination?.total ?? 0}
                currentPageCount={employees.length}
                selectedCount={selectedIds.length}
            />

            {/* Action message */}
            {actionMessage && (
                <div
                    role="status"
                    className="flex items-start justify-between gap-3 rounded-lg border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-800"
                >
                    <p>{actionMessage}</p>

                    <button
                        type="button"
                        onClick={() => setActionMessage("")}
                        aria-label="Dismiss message"
                        className="rounded p-0.5 hover:bg-indigo-100"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* Bulk action toolbar */}
            {canManageEmployees && selectedIds.length > 0 && (
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4 sm:flex-row sm:items-center">
                    <p className="text-sm font-medium text-indigo-900">
                        {selectedIds.length} employee(s) selected
                    </p>

                    <button
                        type="button"
                        onClick={handleBulkDelete}
                        disabled={isMutating}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <Trash2 size={16} />
                        Delete Selected
                    </button>
                </div>
            )}

            {/* Filters */}
            <EmployeeFilters
                search={searchInput}
                department={department}
                role={role}
                status={status}
                organizationId={isSuperAdmin ? organizationId : ""}
                organizations={isSuperAdmin ? organizationOptions : []}
                onSearchChange={handleSearchChange}
                onDepartmentChange={handleDepartmentChange}
                onRoleChange={handleRoleChange}
                onStatusChange={handleStatusChange}
                onOrganizationChange={handleOrganizationChange}
            />

            {/* Employee table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                {isLoading ? (
                    <TableSkeleton />
                ) : isError ? (
                    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                        <div className="mb-4 rounded-full bg-red-50 p-3">
                            <Users className="h-6 w-6 text-red-500" />
                        </div>

                        <h3 className="text-base font-semibold text-slate-900">
                            Unable to load employees
                        </h3>

                        <p className="mt-2 max-w-md text-sm text-slate-500">
                            {error instanceof Error
                                ? error.message
                                : "Something went wrong while loading employees."}
                        </p>

                        <button
                            type="button"
                            onClick={handleRefresh}
                            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
                        >
                            <RefreshCw size={15} />
                            Try Again
                        </button>
                    </div>
                ) : employees.length === 0 ? (
                    <EmptyState
                        title={
                            hasActiveFilters
                                ? "No matching employees found"
                                : "No employees yet"
                        }
                        description={
                            hasActiveFilters
                                ? "Try adjusting your search or filters."
                                : "Add your first employee to get started."
                        }
                        action={
                            hasActiveFilters ? (
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
                                >
                                    Clear Filters
                                </button>
                            ) : canManageEmployees ? (
                                <button
                                    type="button"
                                    onClick={handleAddEmployee}
                                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
                                >
                                    Add Employee
                                </button>
                            ) : undefined
                        }
                    />
                ) : (
                    <>
                        <EmployeeTable
                            employees={employees}
                            organizations={organizations}
                            isSuperAdmin={isSuperAdmin}
                            selectedIds={selectedIds}
                            sortBy={sortBy}
                            sortOrder={sortOrder}
                            canManageEmployees={canManageEmployees}
                            onSelectEmployee={handleSelectEmployee}
                            onSelectAll={handleSelectAll}
                            onSort={handleSort}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                        />

                        {isFetching && (
                            <div className="h-1 w-full overflow-hidden bg-slate-100">
                                <div className="h-full w-1/3 animate-pulse rounded-full bg-indigo-500" />
                            </div>
                        )}

                        {/* Pagination */}
                        <Pagination
                            page={page}
                            limit={PAGE_SIZE}
                            total={totalEmployees}
                            totalPages={totalPages}
                            isLoading={isFetching}
                            onPageChange={setPage}
                        />
                    </>
                )}
            </div>

            {/* Employee form modal */}
            {isFormOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="employee-form-title"
                        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="border-b border-slate-100 px-6 py-5">
                            <div>
                                <h2
                                    id="employee-form-title"
                                    className="text-xl font-bold text-slate-900"
                                >
                                    {editingEmployee
                                        ? "Edit employee"
                                        : "Add new employee"}
                                </h2>

                                <p className="mt-1 text-sm text-slate-500">
                                    {editingEmployee
                                        ? "Update employee information and access."
                                        : "Enter the details to create a new employee."}
                                </p>
                            </div>
                        </div>

                        <div className="p-6">
                            <EmployeeForm
                                key={editingEmployee?.id ?? "new"}
                                employee={editingEmployee ?? undefined}
                                organizations={
                                    isSuperAdmin ? organizations : []
                                }
                                isSuperAdmin={isSuperAdmin}
                                onSuccess={handleFormSuccess}
                                onCancel={handleCloseForm}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EmployeeManagement;
