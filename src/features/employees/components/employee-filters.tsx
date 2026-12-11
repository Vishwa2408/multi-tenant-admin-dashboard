"use client";

import type {
    EmployeeStatus,
    EmployeeRole,
} from "@/types/employee";

interface OrganizationOption {
    id: string;
    name: string;
}

interface EmployeeFiltersProps {
    search: string;
    department: string;
    role: EmployeeRole | "";
    status: EmployeeStatus | "";
    organizationId: string;
    organizations: OrganizationOption[];

    onSearchChange: (value: string) => void;
    onDepartmentChange: (value: string) => void;
    onRoleChange: (value: EmployeeRole | "") => void;
    onStatusChange: (value: EmployeeStatus | "") => void;
    onOrganizationChange: (value: string) => void;
}

const departments = [
    "Engineering",
    "Product",
    "Design",
    "Human Resources",
    "Finance",
    "Sales",
    "Marketing",
    "Operations",
    "Customer Support",
    "Quality Assurance",
];

const inputClassName =
    "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export const EmployeeFilters = ({
    search,
    department,
    role,
    status,
    organizationId,
    organizations,
    onSearchChange,
    onDepartmentChange,
    onRoleChange,
    onStatusChange,
    onOrganizationChange,
}: EmployeeFiltersProps) => {
    const showOrganizationFilter = organizations.length > 0;

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div
                className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${showOrganizationFilter
                    ? "xl:grid-cols-5"
                    : "xl:grid-cols-4"
                    }`}
            >
                {/* Search */}
                <div>
                    <label
                        htmlFor="employee-search"
                        className="mb-1.5 block text-xs font-semibold text-slate-500"
                    >
                        Search employees
                    </label>

                    <input
                        id="employee-search"
                        type="search"
                        value={search}
                        onChange={(event) =>
                            onSearchChange(event.target.value)
                        }
                        placeholder="Name or email..."
                        className={inputClassName}
                    />
                </div>

                {/* Department */}
                <div>
                    <label
                        htmlFor="employee-department"
                        className="mb-1.5 block text-xs font-semibold text-slate-500"
                    >
                        Department
                    </label>

                    <select
                        id="employee-department"
                        value={department}
                        onChange={(event) =>
                            onDepartmentChange(event.target.value)
                        }
                        className={inputClassName}
                    >
                        <option value="">All departments</option>

                        {departments.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Role */}
                <div>
                    <label
                        htmlFor="employee-role"
                        className="mb-1.5 block text-xs font-semibold text-slate-500"
                    >
                        Role
                    </label>

                    <select
                        id="employee-role"
                        value={role}
                        onChange={(event) =>
                            onRoleChange(
                                event.target.value as EmployeeRole | ""
                            )
                        }
                        className={inputClassName}
                    >
                        <option value="">All roles</option>
                        <option value="ORG_ADMIN">
                            Organization Admin
                        </option>
                        <option value="VIEWER">Viewer</option>
                    </select>
                </div>

                {/* Status */}
                <div>
                    <label
                        htmlFor="employee-status"
                        className="mb-1.5 block text-xs font-semibold text-slate-500"
                    >
                        Status
                    </label>

                    <select
                        id="employee-status"
                        value={status}
                        onChange={(event) =>
                            onStatusChange(
                                event.target.value as EmployeeStatus | ""
                            )
                        }
                        className={inputClassName}
                    >
                        <option value="">All statuses</option>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                        <option value="ON_LEAVE">On Leave</option>
                    </select>
                </div>

                {/* Organization - Super Admin only */}
                {showOrganizationFilter && (
                    <div>
                        <label
                            htmlFor="employee-organization"
                            className="mb-1.5 block text-xs font-semibold text-slate-500"
                        >
                            Organization
                        </label>

                        <select
                            id="employee-organization"
                            value={organizationId}
                            onChange={(event) =>
                                onOrganizationChange(event.target.value)
                            }
                            className={inputClassName}
                        >
                            <option value="">All organizations</option>

                            {organizations.map((organization) => (
                                <option
                                    key={organization.id}
                                    value={organization.id}
                                >
                                    {organization.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>
        </div>
    );
};