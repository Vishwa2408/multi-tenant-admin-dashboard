"use client";

import {
    Pencil,
    Trash2,
} from "lucide-react";

import type {
    Employee,
    EmployeeSortField,
} from "@/types/employee";
import type { Organization } from "@/types/organization";
import { SortButton } from "@/components/ui/sort-button";

interface EmployeeTableProps {
    employees: Employee[];
    organizations: Organization[];
    isSuperAdmin: boolean;
    selectedIds: string[];
    sortBy: EmployeeSortField;
    sortOrder: "asc" | "desc";
    canManageEmployees: boolean;
    onSort: (field: EmployeeSortField) => void;
    onSelectAll: (checked: boolean) => void;
    onSelectEmployee: (
        employeeId: string,
        checked: boolean
    ) => void;
    onEdit: (employee: Employee) => void;
    onDelete: (employee: Employee) => void;
}

const EmployeeTable = ({
    employees,
    organizations,
    isSuperAdmin,
    selectedIds,
    sortBy,
    sortOrder,
    canManageEmployees,
    onSort,
    onSelectAll,
    onSelectEmployee,
    onEdit,
    onDelete,
}: EmployeeTableProps) => {
    const selectedIdSet = new Set(selectedIds);

    const organizationNames = new Map(
        organizations.map((organization) => [
            organization.id,
            organization.name,
        ])
    );

    const selectedOnPage = employees.filter((employee) =>
        selectedIdSet.has(employee.id)
    ).length;

    const allSelected =
        employees.length > 0 &&
        selectedOnPage === employees.length;

    const someSelected =
        selectedOnPage > 0 && !allSelected;

    const getSortDirection = (
        field: EmployeeSortField
    ): "ascending" | "descending" | "none" => {
        if (sortBy !== field) {
            return "none";
        }

        return sortOrder === "asc"
            ? "ascending"
            : "descending";
    };

    const checkboxClassName =
        "h-4 w-4 cursor-pointer rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2";

    const actionButtonClassName =
        "rounded-lg p-2 text-slate-500 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
                <caption className="sr-only">
                    Employee management table
                </caption>

                <thead className="border-b border-slate-100 bg-slate-50">
                    <tr>
                        {canManageEmployees && (
                            <th
                                scope="col"
                                className="w-12 px-5 py-4"
                            >
                                <input
                                    type="checkbox"
                                    aria-label="Select all employees on this page"
                                    checked={allSelected}
                                    ref={(element) => {
                                        if (element) {
                                            element.indeterminate =
                                                someSelected;
                                        }
                                    }}
                                    onChange={(event) =>
                                        onSelectAll(
                                            event.target.checked
                                        )
                                    }
                                    className={checkboxClassName}
                                />
                            </th>
                        )}

                        <th
                            scope="col"
                            aria-sort={getSortDirection("firstName")}
                            className="px-5 py-4"
                        >
                            <SortButton
                                field="firstName"
                                sortBy={sortBy}
                                sortOrder={sortOrder}
                                onSort={onSort}
                            >
                                Employee
                            </SortButton>
                        </th>

                        {isSuperAdmin && (
                            <th scope="col" className="px-5 py-4">
                                Organization
                            </th>
                        )}

                        <th
                            scope="col"
                            aria-sort={getSortDirection("email")}
                            className="px-5 py-4"
                        >
                            <SortButton
                                field="email"
                                sortBy={sortBy}
                                sortOrder={sortOrder}
                                onSort={onSort}
                            >
                                Email
                            </SortButton>
                        </th>

                        <th
                            scope="col"
                            aria-sort={getSortDirection("department")}
                            className="px-5 py-4"
                        >
                            <SortButton
                                field="department"
                                sortBy={sortBy}
                                sortOrder={sortOrder}
                                onSort={onSort}
                            >
                                Department
                            </SortButton>
                        </th>

                        <th
                            scope="col"
                            aria-sort={getSortDirection("designation")}
                            className="px-5 py-4"
                        >
                            <SortButton
                                field="designation"
                                sortBy={sortBy}
                                sortOrder={sortOrder}
                                onSort={onSort}
                            >
                                Designation
                            </SortButton>
                        </th>

                        <th
                            scope="col"
                            aria-sort={getSortDirection("role")}
                            className="px-5 py-4"
                        >
                            <SortButton
                                field="role"
                                sortBy={sortBy}
                                sortOrder={sortOrder}
                                onSort={onSort}
                            >
                                Role
                            </SortButton>
                        </th>

                        <th
                            scope="col"
                            aria-sort={getSortDirection("status")}
                            className="px-5 py-4"
                        >
                            <SortButton
                                field="status"
                                sortBy={sortBy}
                                sortOrder={sortOrder}
                                onSort={onSort}
                            >
                                Status
                            </SortButton>
                        </th>

                        {canManageEmployees && (
                            <th
                                scope="col"
                                className="px-5 py-4 text-right"
                            >
                                Actions
                            </th>
                        )}
                    </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                    {employees.map((employee) => {
                        const fullName =
                            `${employee.firstName} ${employee.lastName}`;

                        const isSelected = selectedIdSet.has(
                            employee.id
                        );

                        return (
                            <tr
                                key={employee.id}
                                className="transition hover:bg-slate-50"
                            >
                                {canManageEmployees && (
                                    <td className="px-5 py-4">
                                        <input
                                            type="checkbox"
                                            aria-label={`Select ${fullName}`}
                                            checked={isSelected}
                                            onChange={(event) =>
                                                onSelectEmployee(
                                                    employee.id,
                                                    event.target.checked
                                                )
                                            }
                                            className={checkboxClassName}
                                        />
                                    </td>
                                )}

                                <th
                                    scope="row"
                                    className="px-5 py-4 font-normal"
                                >
                                    <div className="font-medium text-slate-800">
                                        {fullName}
                                    </div>

                                    <div className="mt-1 text-xs text-slate-400">
                                        {employee.id}
                                    </div>
                                </th>

                                {isSuperAdmin && (
                                    <td className="px-5 py-4 text-sm text-slate-600">
                                        {organizationNames.get(
                                            employee.organizationId
                                        ) ?? "—"}
                                    </td>
                                )}

                                <td className="px-5 py-4 text-sm text-slate-600">
                                    {employee.email}
                                </td>

                                <td className="px-5 py-4 text-sm text-slate-600">
                                    {employee.department}
                                </td>

                                <td className="px-5 py-4 text-sm text-slate-600">
                                    {employee.designation}
                                </td>

                                <td className="px-5 py-4 text-sm text-slate-600">
                                    {employee.role === "ORG_ADMIN"
                                        ? "Organization Admin"
                                        : "Viewer"}
                                </td>

                                <td className="px-5 py-4">
                                    <span
                                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${employee.status === "ACTIVE"
                                            ? "bg-emerald-50 text-emerald-700"
                                            : employee.status === "INACTIVE"
                                                ? "bg-slate-100 text-slate-600"
                                                : "bg-amber-50 text-amber-700"
                                            }`}
                                    >
                                        {employee.status === "ON_LEAVE"
                                            ? "On Leave"
                                            : employee.status === "ACTIVE"
                                                ? "Active"
                                                : "Inactive"}
                                    </span>
                                </td>

                                {canManageEmployees && (
                                    <td className="px-5 py-4">
                                        <div className="flex justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onEdit(employee)
                                                }
                                                aria-label={`Edit ${fullName}`}
                                                className={`${actionButtonClassName} hover:bg-indigo-50 hover:text-indigo-600`}
                                            >
                                                <Pencil
                                                    size={16}
                                                    aria-hidden="true"
                                                />
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onDelete(employee)
                                                }
                                                aria-label={`Delete ${fullName}`}
                                                className={`${actionButtonClassName} hover:bg-red-50 hover:text-red-600`}
                                            >
                                                <Trash2
                                                    size={16}
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        </div>
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default EmployeeTable;
