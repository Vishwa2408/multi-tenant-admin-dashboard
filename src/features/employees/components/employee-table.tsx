"use client";

import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    Pencil,
    Trash2,
} from "lucide-react";

import type {
    Employee,
    EmployeeSortField,
} from "@/types/employee";

interface EmployeeTableProps {
    employees: Employee[];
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

    const selectedOnPage = employees.filter((employee) =>
        selectedIds.includes(employee.id)
    ).length;


    const allSelected =
        employees.length > 0 &&
        selectedOnPage === employees.length;

    const someSelected =
        selectedOnPage > 0 &&
        !allSelected;


    const SortButton = ({
        field,
        children,
    }: {
        field: EmployeeSortField;
        children: React.ReactNode;
    }) => (
        <button
            type="button"
            onClick={() => onSort(field)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 transition hover:text-indigo-600"
        >
            {children}

            {sortBy === field ? (
                sortOrder === "asc" ? (
                    <ArrowUp size={13} />
                ) : (
                    <ArrowDown size={13} />
                )
            ) : (
                <ArrowUpDown size={13} />
            )}
        </button>
    );

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
                <thead className="border-b border-slate-100 bg-slate-50">
                    <tr>
                        {canManageEmployees && (
                            <th className="w-12 px-5 py-4">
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
                                />
                            </th>
                        )}

                        <th className="px-5 py-4">
                            <SortButton field="firstName">
                                Employee
                            </SortButton>
                        </th>

                        <th className="px-5 py-4">
                            <SortButton field="email">
                                Email
                            </SortButton>
                        </th>

                        <th className="px-5 py-4">
                            <SortButton field="department">
                                Department
                            </SortButton>
                        </th>

                        <th className="px-5 py-4">
                            <SortButton field="designation">
                                Designation
                            </SortButton>
                        </th>

                        <th className="px-5 py-4">
                            <SortButton field="role">
                                Role
                            </SortButton>
                        </th>

                        <th className="px-5 py-4">
                            <SortButton field="status">
                                Status
                            </SortButton>
                        </th>

                        {canManageEmployees && (
                            <th className="px-5 py-4 text-right">
                                Actions
                            </th>
                        )}
                    </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                    {employees.map((employee) => (
                        <tr
                            key={employee.id}
                            className="transition hover:bg-slate-50"
                        >
                            {canManageEmployees && (
                                <td className="px-5 py-4">
                                    <input
                                        type="checkbox"
                                        aria-label={`Select ${employee.firstName} ${employee.lastName}`}
                                        checked={selectedIds.includes(
                                            employee.id
                                        )}
                                        onChange={(event) =>
                                            onSelectEmployee(
                                                employee.id,
                                                event.target.checked
                                            )
                                        }
                                    />
                                </td>
                            )}

                            <td className="px-5 py-4">
                                <div className="font-medium text-slate-800">
                                    {employee.firstName}{" "}
                                    {employee.lastName}
                                </div>

                                <div className="mt-1 text-xs text-slate-400">
                                    {employee.id}
                                </div>
                            </td>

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
                                            aria-label={`Edit ${employee.firstName}`}
                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                                        >
                                            <Pencil size={16} />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                onDelete(employee)
                                            }
                                            aria-label={`Delete ${employee.firstName}`}
                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default EmployeeTable;