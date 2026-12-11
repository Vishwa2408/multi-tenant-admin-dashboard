
"use client";

import { useEffect, useState } from "react";
import { joiResolver } from "@hookform/resolvers/joi";
import { useForm } from "react-hook-form";

import {
    Loader2,
    Save,
    UserPlus,
} from "lucide-react";

import FormField from "@/components/ui/form-field";

import { ApiError } from "@/lib/api/client";

import {
    useCreateEmployee,
    useUpdateEmployee,
    useEmployee,
} from "@/features/employees/hooks/employee-queries";

import { createEmployeeSchema } from "@/features/employees/schemas/employee-schema";

import type {
    Employee,
    CreateEmployeeInput,
    UpdateEmployeeInput,
    EmployeeRole,
    EmployeeStatus,
} from "@/types/employee";

import type { Organization } from "@/types/organization";

interface EmployeeFormProps {
    employee?: Employee;
    organizations?: Organization[];
    isSuperAdmin?: boolean;
    onSuccess: (employee: Employee) => void;
    onCancel: () => void;
}

type EmployeeFormValues = {
    firstName: string;
    lastName: string;
    email: string;
    department: string;
    designation: string;
    role: EmployeeRole;
    status: EmployeeStatus;
    joiningDate: string;
    organizationId?: string;
};

const inputClassName =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const EmployeeForm = ({
    employee,
    organizations = [],
    isSuperAdmin = false,
    onSuccess,
    onCancel,
}: EmployeeFormProps) => {
    const isEditMode = Boolean(employee);

    const createMutation = useCreateEmployee();
    const updateMutation = useUpdateEmployee();

    const [currentVersion, setCurrentVersion] = useState(
        employee?.version ?? 1
    );

    const [hasVersionConflict, setHasVersionConflict] =
        useState(false);

    const employeeQuery = useEmployee(
        employee?.id ?? ""
    );

    const isSubmitting =
        createMutation.isPending || updateMutation.isPending;

    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: {
            errors,
            isDirty,
        },
    } = useForm<EmployeeFormValues>({
        resolver: joiResolver(createEmployeeSchema),
        defaultValues: {
            firstName: employee?.firstName ?? "",
            lastName: employee?.lastName ?? "",
            email: employee?.email ?? "",
            department: employee?.department ?? "",
            designation: employee?.designation ?? "",
            role: employee?.role ?? "VIEWER",
            status: employee?.status ?? "ACTIVE",
            joiningDate: employee?.joiningDate ?? "",
            organizationId: employee?.organizationId ?? "",
        },
    });

    // Update form values when switching employees.
    useEffect(() => {
        reset({
            firstName: employee?.firstName ?? "",
            lastName: employee?.lastName ?? "",
            email: employee?.email ?? "",
            department: employee?.department ?? "",
            designation: employee?.designation ?? "",
            role: employee?.role ?? "VIEWER",
            status: employee?.status ?? "ACTIVE",
            joiningDate: employee?.joiningDate ?? "",
            organizationId: employee?.organizationId ?? "",
        });

        setCurrentVersion(employee?.version ?? 1);
        setHasVersionConflict(false);
    }, [employee, reset]);

    const onSubmit = async (values: EmployeeFormValues) => {
        // Organization is required when a Super Admin creates an employee.
        if (
            !isEditMode &&
            isSuperAdmin &&
            !values.organizationId?.trim()
        ) {
            setError("organizationId", {
                type: "manual",
                message: "Please select an organization.",
            });

            return;
        }

        try {
            if (isEditMode && employee) {
                const input: UpdateEmployeeInput = {
                    firstName: values.firstName,
                    lastName: values.lastName,
                    email: values.email,
                    department: values.department,
                    designation: values.designation,
                    role: values.role,
                    status: values.status,
                    joiningDate: values.joiningDate,
                    expectedVersion: currentVersion,
                };

                const updatedEmployee =
                    await updateMutation.mutateAsync({
                        employeeId: employee.id,
                        input,
                    });

                onSuccess(updatedEmployee);
                return;
            }

            const input: CreateEmployeeInput = {
                firstName: values.firstName,
                lastName: values.lastName,
                email: values.email,
                department: values.department,
                designation: values.designation,
                role: values.role,
                status: values.status,
                joiningDate: values.joiningDate,
                ...(isSuperAdmin
                    ? { organizationId: values.organizationId }
                    : {}),
            };

            const createdEmployee =
                await createMutation.mutateAsync(input);

            onSuccess(createdEmployee);
        } catch (error) {
            const message =
                error instanceof ApiError
                    ? error.message
                    : "Unable to save employee. Please try again.";

            if (
                error instanceof ApiError &&
                error.status === 409 &&
                error.code === "VERSION_CONFLICT"
            ) {
                setHasVersionConflict(true);
            }

            setError("root.server", {
                type: "server",
                message,
            });
        }
    };

    // Reload the latest employee after a version conflict.
    const handleReloadLatest = async () => {
        const result = await employeeQuery.refetch();

        if (!result.data) {
            setError("root.server", {
                type: "server",
                message:
                    "Unable to load the latest employee details. Please try again.",
            });

            return;
        }

        const latest = result.data;

        reset({
            firstName: latest.firstName,
            lastName: latest.lastName,
            email: latest.email,
            department: latest.department,
            designation: latest.designation,
            role: latest.role,
            status: latest.status,
            joiningDate: latest.joiningDate,
            organizationId: latest.organizationId,
        });

        setCurrentVersion(latest.version);
        setHasVersionConflict(false);
    };

    const handleCancel = () => {
        if (
            isDirty &&
            !window.confirm(
                "You have unsaved changes. Are you sure you want to cancel?"
            )
        ) {
            return;
        }

        onCancel();
    };

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
            noValidate
        >
            {errors.root?.server?.message && (
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                    {errors.root.server.message}
                </div>
            )}

            {hasVersionConflict && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm text-amber-800">
                        This employee was modified by another administrator.
                        Reload the latest details before saving your changes.
                    </p>

                    <button
                        type="button"
                        onClick={handleReloadLatest}
                        disabled={employeeQuery.isFetching}
                        className="mt-3 rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {employeeQuery.isFetching
                            ? "Loading latest details..."
                            : "Reload latest employee details"}
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FormField
                    id="firstName"
                    label="First name"
                    required
                    error={errors.firstName?.message}
                >
                    <input
                        id="firstName"
                        {...register("firstName")}
                        className={inputClassName}
                        placeholder="Enter first name"
                        disabled={isSubmitting}
                    />
                </FormField>

                <FormField
                    id="lastName"
                    label="Last name"
                    required
                    error={errors.lastName?.message}
                >
                    <input
                        id="lastName"
                        {...register("lastName")}
                        className={inputClassName}
                        placeholder="Enter last name"
                        disabled={isSubmitting}
                    />
                </FormField>

                <div className="sm:col-span-2">
                    <FormField
                        id="email"
                        label="Email address"
                        required
                        error={errors.email?.message}
                    >
                        <input
                            id="email"
                            type="email"
                            {...register("email")}
                            className={inputClassName}
                            placeholder="name@company.com"
                            disabled={isSubmitting}
                        />
                    </FormField>
                </div>

                <FormField
                    id="department"
                    label="Department"
                    required
                    error={errors.department?.message}
                >
                    <input
                        id="department"
                        {...register("department")}
                        className={inputClassName}
                        placeholder="e.g. Engineering"
                        disabled={isSubmitting}
                    />
                </FormField>

                <FormField
                    id="designation"
                    label="Designation"
                    required
                    error={errors.designation?.message}
                >
                    <input
                        id="designation"
                        {...register("designation")}
                        className={inputClassName}
                        placeholder="e.g. Frontend Developer"
                        disabled={isSubmitting}
                    />
                </FormField>

                <FormField
                    id="role"
                    label="Access role"
                    required
                    error={errors.role?.message}
                >
                    <select
                        id="role"
                        {...register("role")}
                        className={inputClassName}
                        disabled={isSubmitting}
                    >
                        <option value="VIEWER">Viewer</option>
                        <option value="ORG_ADMIN">
                            Organization Admin
                        </option>
                    </select>
                </FormField>

                <FormField
                    id="status"
                    label="Status"
                    required
                    error={errors.status?.message}
                >
                    <select
                        id="status"
                        {...register("status")}
                        className={inputClassName}
                        disabled={isSubmitting}
                    >
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                        <option value="ON_LEAVE">On Leave</option>
                    </select>
                </FormField>

                <FormField
                    id="joiningDate"
                    label="Joining date"
                    required
                    error={errors.joiningDate?.message}
                >
                    <input
                        id="joiningDate"
                        type="date"
                        {...register("joiningDate")}
                        className={inputClassName}
                        disabled={isSubmitting}
                    />
                </FormField>

                {isSuperAdmin && !isEditMode && (
                    <div className="sm:col-span-2">
                        <FormField
                            id="organizationId"
                            label="Organization"
                            required
                            error={errors.organizationId?.message}
                        >
                            <select
                                id="organizationId"
                                {...register("organizationId")}
                                className={inputClassName}
                                disabled={isSubmitting}
                            >
                                <option value="">
                                    Select an organization
                                </option>

                                {organizations.map((organization) => (
                                    <option
                                        key={organization.id}
                                        value={organization.id}
                                    >
                                        {organization.name}
                                    </option>
                                ))}
                            </select>
                        </FormField>
                    </div>
                )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isSubmitting}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {isSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isEditMode ? (
                        <Save className="h-4 w-4" />
                    ) : (
                        <UserPlus className="h-4 w-4" />
                    )}

                    {isSubmitting
                        ? "Saving..."
                        : isEditMode
                            ? "Save changes"
                            : "Create employee"}
                </button>
            </div>
        </form>
    );
};

export default EmployeeForm;
