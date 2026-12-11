"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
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

import { useAuthStore } from "@/store/auth-store";

import type {
    Employee,
    EmployeeListParams,
    EmployeeRole,
    EmployeeSortField,
    EmployeeStatus,
} from "@/types/employee";
import type { Organization } from "@/types/organization";

import { EmployeeStats } from "./employee-stats";
import { EmployeeFilters } from "./employee-filters";
import EmployeeTable from "./employee-table";

import { Pagination } from "@/components/common/pagination";
import { TableSkeleton } from "@/components/common/table-skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { useOrganizations } from "@/features/organizations/services/hooks/organization-queries";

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

const getValidPage = (value: string | null): number => {
    const page = Number(value);

    return Number.isInteger(page) && page > 0 ? page : 1;
};

const getValidRole = (
    value: string | null
): EmployeeRole | "" => {
    return EMPLOYEE_ROLES.includes(value as EmployeeRole)
        ? (value as EmployeeRole)
        : "";
};

const getValidStatus = (
    value: string | null
): EmployeeStatus | "" => {
    return EMPLOYEE_STATUSES.includes(value as EmployeeStatus)
        ? (value as EmployeeStatus)
        : "";
};

const getValidSortField = (
    value: string | null
): EmployeeSortField => {
    return SORT_FIELDS.includes(value as EmployeeSortField)
        ? (value as EmployeeSortField)
        : "createdAt";
};

const getValidSortOrder = (
    value: string | null
): "asc" | "desc" => {
    return value === "asc" ? "asc" : "desc";
};

const EmployeeManagement = () => {
    // Navigation.
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // Authentication and permissions.
    const user = useAuthStore((state) => state.user);

    // Track the last URL query that was synchronized.
    const lastUrlQueryRef = useRef(searchParams.toString());

    // Prevent state-to-URL synchronization while applying browser navigation.
    const isApplyingUrlRef = useRef(false);

    const isSuperAdmin = user?.role === "SUPER_ADMIN";

    const canManageEmployees =
        user?.role === "SUPER_ADMIN" ||
        user?.role === "ORG_ADMIN";

    // Initial URL values.
    const initialSearch = searchParams.get("search") ?? "";

    // Search and filter state.
    const [searchInput, setSearchInput] = useState(initialSearch);
    const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);

    const [page, setPage] = useState(
        getValidPage(searchParams.get("page"))
    );

    const [department, setDepartment] = useState(
        searchParams.get("department") ?? ""
    );

    const [role, setRole] = useState<EmployeeRole | "">(
        getValidRole(searchParams.get("role"))
    );

    const [status, setStatus] = useState<EmployeeStatus | "">(
        getValidStatus(searchParams.get("status"))
    );

    const [organizationId, setOrganizationId] = useState(
        searchParams.get("organizationId") ?? ""
    );

    // Sorting state.
    const [sortBy, setSortBy] = useState<EmployeeSortField>(
        getValidSortField(searchParams.get("sortBy"))
    );

    const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
        getValidSortOrder(searchParams.get("sortOrder"))
    );

    // Table selection and feedback.
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [actionMessage, setActionMessage] = useState("");

    // Build employee API parameters.
    const queryParams = useMemo<EmployeeListParams>(
        () => ({
            page,
            limit: PAGE_SIZE,
            search: debouncedSearch || undefined,
            department: department || undefined,
            role: role || undefined,
            status: status || undefined,
            organizationId: organizationId || undefined,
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
        ]
    );

    // Fetch employee data.
    const {
        data,
        isLoading,
        isFetching,
        isError,
        isPlaceholderData,
        error,
        refetch,
    } = useEmployees(queryParams, Boolean(user));

    // Fetch organizations for the Super Admin filter.
    const { data: organizations = [] } = useOrganizations(
        isSuperAdmin ? user?.id : undefined
    );

    // Employee mutations.
    const bulkDeleteMutation = useBulkDeleteEmployees();
    const deleteMutation = useDeleteEmployee();

    // Derived employee data.
    const employees = data?.data ?? [];
    const pagination = data?.pagination;

    const totalPages = pagination?.totalPages ?? 0;
    const totalEmployees = pagination?.total ?? 0;

    // Explicitly type the organization options passed to EmployeeFilters.
    const organizationOptions = useMemo<
        Array<Pick<Organization, "id" | "name">>
    >(
        () =>
            organizations.map((organization: Organization) => ({
                id: organization.id,
                name: organization.name,
            })),
        [organizations]
    );

    // Debounce search input.
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
        }, DEBOUNCE_DELAY);

        return () => clearTimeout(timer);
    }, [searchInput]);

    // Synchronize state when browser Back/Forward changes the URL.
    useEffect(() => {
        const currentQuery = searchParams.toString();

        // No new URL navigation to synchronize.
        if (currentQuery === lastUrlQueryRef.current) {
            return;
        }

        lastUrlQueryRef.current = currentQuery;
        isApplyingUrlRef.current = true;

        const urlSearch = searchParams.get("search") ?? "";

        setSearchInput(urlSearch);
        setDebouncedSearch(urlSearch);

        setPage(getValidPage(searchParams.get("page")));
        setDepartment(searchParams.get("department") ?? "");
        setRole(getValidRole(searchParams.get("role")));
        setStatus(getValidStatus(searchParams.get("status")));
        setOrganizationId(searchParams.get("organizationId") ?? "");
        setSortBy(getValidSortField(searchParams.get("sortBy")));
        setSortOrder(getValidSortOrder(searchParams.get("sortOrder")));
    }, [searchParams]);

    // Keep filters and pagination reflected in the URL.
    useEffect(() => {
        // Don't write old state back while applying browser navigation.
        if (isApplyingUrlRef.current) {
            isApplyingUrlRef.current = false;
            return;
        }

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

        if (organizationId && isSuperAdmin) {
            params.set("organizationId", organizationId);
        }

        params.set("sortBy", sortBy);
        params.set("sortOrder", sortOrder);

        const nextQuery = params.toString();
        const currentQuery = searchParams.toString();

        if (nextQuery === currentQuery) {
            return;
        }

        // Update the reference before navigation to prevent synchronization loops.
        lastUrlQueryRef.current = nextQuery;

        const nextUrl = nextQuery
            ? `${pathname}?${nextQuery}`
            : pathname;

        // Push creates a browser history entry for Back/Forward navigation.
        router.push(nextUrl, { scroll: false });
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

    // Clear selection when the displayed result set changes.
    useEffect(() => {
        setSelectedIds([]);
    }, [
        page,
        debouncedSearch,
        department,
        role,
        status,
        organizationId,
        sortBy,
        sortOrder,
    ]);

    // Correct the page if deletion makes the current page invalid.
    useEffect(() => {
        if (!data || isPlaceholderData) {
            return;
        }

        if (totalPages === 0 && page > 1) {
            setPage(1);
            return;
        }

        if (totalPages > 0 && page > totalPages) {
            setPage(totalPages);
        }
    }, [data, isPlaceholderData, page, totalPages]);

    // Select or deselect all employees on the current page.
    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedIds(employees.map((employee) => employee.id));
            return;
        }

        setSelectedIds([]);
    };

    // Select or deselect an individual employee.
    const handleSelectEmployee = (
        employeeId: string,
        checked: boolean
    ) => {
        setSelectedIds((current) => {
            if (checked) {
                return current.includes(employeeId)
                    ? current
                    : [...current, employeeId];
            }

            return current.filter((id) => id !== employeeId);
        });
    };

    // Handle table sorting.
    const handleSort = (field: EmployeeSortField) => {
        if (sortBy === field) {
            setSortOrder((previous) =>
                previous === "asc" ? "desc" : "asc"
            );
        } else {
            setSortBy(field);
            setSortOrder("asc");
        }

        setPage(1);
    };

    // Delete selected employees.
    const handleBulkDelete = async () => {
        if (
            selectedIds.length === 0 ||
            bulkDeleteMutation.isPending
        ) {
            return;
        }

        const confirmed = window.confirm(
            `Delete ${selectedIds.length} selected employee(s)? This action cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        try {
            const result =
                await bulkDeleteMutation.mutateAsync(selectedIds);

            setSelectedIds([]);

            setActionMessage(
                `${result.deletedCount} employee(s) deleted successfully.`
            );
        } catch (error) {
            setActionMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to delete selected employees."
            );
        }
    };

    // Delete an individual employee.
    const handleDelete = async (employee: Employee) => {
        if (deleteMutation.isPending) {
            return;
        }

        const confirmed = window.confirm(
            `Delete ${employee.firstName} ${employee.lastName}?`
        );

        if (!confirmed) {
            return;
        }

        try {
            await deleteMutation.mutateAsync(employee.id);

            setActionMessage("Employee deleted successfully.");

            setSelectedIds((previous) =>
                previous.filter((id) => id !== employee.id)
            );
        } catch (error) {
            setActionMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to delete employee."
            );
        }
    };

    // Navigate to employee edit page.
    const handleEdit = (employee: Employee) => {
        router.push(`/employees/${employee.id}/edit`);
    };

    // Clear all filters.
    const clearFilters = () => {
        setSearchInput("");
        setDebouncedSearch("");
        setDepartment("");
        setRole("");
        setStatus("");
        setOrganizationId("");
        setPage(1);
    };

    // Determine whether any filters are active.
    const hasFilters =
        Boolean(searchInput.trim()) ||
        Boolean(department) ||
        Boolean(role) ||
        Boolean(status) ||
        Boolean(organizationId);

    return (
        <div className="space-y-6">
            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                        <span>Workspace</span>
                        <span>/</span>
                        <span className="text-indigo-600">Employees</span>
                    </div>

                    <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        Employees
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Manage your team, employee details and access.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => void refetch()}
                        disabled={isFetching}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={isFetching ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>

                    {canManageEmployees && (
                        <Link
                            href="/employees/new"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                        >
                            <Plus size={17} />
                            Add employee
                        </Link>
                    )}
                </div>
            </div>

            {/* Summary cards */}
            <EmployeeStats
                totalEmployees={totalEmployees}
                currentPageCount={employees.length}
                selectedCount={selectedIds.length}
            />

            {/* Employee table container */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-4 sm:p-5">
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900">
                                All employees
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Search and manage employee records.
                            </p>
                        </div>

                        {selectedIds.length > 0 && canManageEmployees && (
                            <button
                                type="button"
                                onClick={handleBulkDelete}
                                disabled={bulkDeleteMutation.isPending}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                            >
                                <Trash2 size={16} />

                                {bulkDeleteMutation.isPending
                                    ? "Deleting..."
                                    : `Delete selected (${selectedIds.length})`}
                            </button>
                        )}
                    </div>

                    {/* Search and filters */}
                    <div className="mt-5">
                        <EmployeeFilters
                            search={searchInput}
                            department={department}
                            role={role}
                            status={status}
                            organizationId={organizationId}
                            organizations={
                                isSuperAdmin ? organizationOptions : []
                            }
                            onSearchChange={(value) => {
                                setSearchInput(value);
                                setPage(1);
                            }}
                            onDepartmentChange={(value) => {
                                setDepartment(value);
                                setPage(1);
                            }}
                            onRoleChange={(value) => {
                                setRole(value);
                                setPage(1);
                            }}
                            onStatusChange={(value) => {
                                setStatus(value);
                                setPage(1);
                            }}
                            onOrganizationChange={(value) => {
                                setOrganizationId(value);
                                setPage(1);
                            }}
                        />
                    </div>
                </div>

                {/* Action feedback */}
                {actionMessage && (
                    <div
                        role="status"
                        className="flex items-center justify-between border-b border-indigo-100 bg-indigo-50 px-5 py-3 text-sm text-indigo-800"
                    >
                        <span>{actionMessage}</span>

                        <button
                            type="button"
                            onClick={() => setActionMessage("")}
                            aria-label="Dismiss message"
                        >
                            <X size={16} />
                        </button>
                    </div>
                )}

                {/* Initial loading state */}
                {isLoading && (
                    <TableSkeleton rows={6} />
                )}

                {/* Initial error state */}
                {isError && !data && (
                    <div className="p-10 text-center">
                        <p className="font-semibold text-slate-900">
                            We couldn't load employees.
                        </p>

                        <p className="mt-2 text-sm text-slate-500">
                            {error instanceof Error
                                ? error.message
                                : "Please try again."}
                        </p>

                        <button
                            type="button"
                            onClick={() => void refetch()}
                            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                        >
                            Try again
                        </button>
                    </div>
                )}

                {/* Employee table and empty state */}
                {!isLoading && (!isError || Boolean(data)) && (
                    <>
                        {/* Background refresh error */}
                        {isError && data && (
                            <div
                                role="alert"
                                className="border-b border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-800"
                            >
                                We couldn't refresh the employee list.
                                Showing the previously loaded data.

                                <button
                                    type="button"
                                    onClick={() => void refetch()}
                                    className="ml-2 font-semibold underline"
                                >
                                    Retry
                                </button>
                            </div>
                        )}

                        {employees.length > 0 ? (
                            <div className="overflow-x-auto">
                                <EmployeeTable
                                    employees={employees}
                                    selectedIds={selectedIds}
                                    sortBy={sortBy}
                                    sortOrder={sortOrder}
                                    canManageEmployees={canManageEmployees}
                                    onSort={handleSort}
                                    onSelectAll={handleSelectAll}
                                    onSelectEmployee={handleSelectEmployee}
                                    onEdit={handleEdit}
                                    onDelete={handleDelete}
                                />
                            </div>
                        ) : (
                            <EmptyState
                                icon={<Users size={25} />}
                                title="No employees found"
                                description="Try changing your search or filters."
                                action={
                                    hasFilters ? (
                                        <button
                                            type="button"
                                            onClick={clearFilters}
                                            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                                        >
                                            Clear all filters
                                        </button>
                                    ) : undefined
                                }
                            />
                        )}

                        {/* Pagination */}
                        {employees.length > 0 && (
                            <Pagination
                                page={page}
                                limit={PAGE_SIZE}
                                total={totalEmployees}
                                totalPages={totalPages}
                                isLoading={isFetching}
                                onPageChange={(nextPage) => {
                                    setPage(nextPage);
                                    setSelectedIds([]);
                                }}
                            />
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default EmployeeManagement;