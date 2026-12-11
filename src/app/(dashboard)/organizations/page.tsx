"use client";

import { useState } from "react";
import {
    Building2,
    MapPin,
    Pencil,
    Plus,
    RefreshCw,
    Users,
} from "lucide-react";

import { useAuthStore } from "@/store/auth-store";
import { useOrganizations } from "@/features/organizations/services/hooks/organization-queries";

import OrganizationForm from "@/features/organizations/components/organization-form";

import type { Organization } from "@/types/organization";

const formatDate = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(date);
};

const OrganizationsPage = () => {
    const user = useAuthStore((state) => state.user);

    const {
        data: organizations = [],
        isLoading,
        isError,
        error,
        refetch,
        isFetching,
    } = useOrganizations(
        user?.role === "SUPER_ADMIN" ? user.id : undefined
    );

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingOrganization, setEditingOrganization] =
        useState<Organization | undefined>(undefined);

    const openCreateForm = () => {
        setEditingOrganization(undefined);
        setIsFormOpen(true);
    };

    const openEditForm = (organization: Organization) => {
        setEditingOrganization(organization);
        setIsFormOpen(true);
    };

    const closeForm = () => {
        setIsFormOpen(false);
        setEditingOrganization(undefined);
    };

    const handleSuccess = () => {
        closeForm();
    };

    if (user?.role !== "SUPER_ADMIN") {
        return (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
                <h2 className="font-semibold text-rose-800">
                    Access denied
                </h2>
                <p className="mt-1 text-sm text-rose-700">
                    Only Super Admins can manage organizations.
                </p>
            </div>
        );
    }

    const activeCount = organizations.filter(
        (organization) => organization.status === "ACTIVE"
    ).length;

    const totalEmployees = organizations.reduce(
        (total, organization) =>
            total + organization.employeeCount,
        0
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Organizations
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Create and manage organizations across your platform.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={openCreateForm}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4" />
                    Add organization
                </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-500">
                            Total organizations
                        </p>
                        <Building2 className="h-5 w-5 text-indigo-600" />
                    </div>
                    <p className="mt-3 text-2xl font-bold text-slate-900">
                        {organizations.length}
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-500">
                            Active organizations
                        </p>
                        <Building2 className="h-5 w-5 text-emerald-600" />
                    </div>
                    <p className="mt-3 text-2xl font-bold text-slate-900">
                        {activeCount}
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-500">
                            Total employees
                        </p>
                        <Users className="h-5 w-5 text-blue-600" />
                    </div>
                    <p className="mt-3 text-2xl font-bold text-slate-900">
                        {totalEmployees.toLocaleString("en-IN")}
                    </p>
                </div>
            </div>

            {isFormOpen && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <div className="mb-5">
                        <h2 className="text-lg font-semibold text-slate-900">
                            {editingOrganization
                                ? "Edit organization"
                                : "Create organization"}
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            {editingOrganization
                                ? "Update the organization details."
                                : "Enter the details for the new organization."}
                        </p>
                    </div>

                    <OrganizationForm
                        organization={editingOrganization}
                        onSuccess={handleSuccess}
                        onCancel={closeForm}
                    />
                </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            All organizations
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            {organizations.length} organization
                            {organizations.length === 1 ? "" : "s"} found
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => void refetch()}
                        disabled={isFetching}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
                        />
                        Refresh
                    </button>
                </div>

                {isLoading ? (
                    <div className="space-y-3 p-5">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div
                                key={index}
                                className="h-16 animate-pulse rounded-xl bg-slate-100"
                            />
                        ))}
                    </div>
                ) : isError ? (
                    <div className="p-8 text-center">
                        <p className="font-medium text-slate-800">
                            Unable to load organizations.
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                            {error instanceof Error
                                ? error.message
                                : "Something went wrong. Please try again."}
                        </p>
                        <button
                            type="button"
                            onClick={() => void refetch()}
                            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                        >
                            Try again
                        </button>
                    </div>
                ) : organizations.length === 0 ? (
                    <div className="p-10 text-center">
                        <Building2 className="mx-auto h-10 w-10 text-slate-300" />
                        <h3 className="mt-3 font-semibold text-slate-900">
                            No organizations yet
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Create your first organization to get started.
                        </p>
                        <button
                            type="button"
                            onClick={openCreateForm}
                            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                        >
                            Add organization
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="px-5 py-4 font-semibold">
                                        Organization
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Industry
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Location
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Employees
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Status
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Created
                                    </th>
                                    <th className="px-5 py-4 text-right font-semibold">
                                        Actions
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {organizations.map((organization) => (
                                    <tr
                                        key={organization.id}
                                        className="transition hover:bg-slate-50/70"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="font-semibold text-slate-900">
                                                {organization.name}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {organization.slug}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {organization.email}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {organization.industry}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className="inline-flex items-center gap-2 text-slate-600">
                                                <MapPin className="h-4 w-4 text-slate-400" />
                                                {organization.location}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className="inline-flex items-center gap-2 text-slate-700">
                                                <Users className="h-4 w-4 text-slate-400" />
                                                {organization.employeeCount.toLocaleString("en-IN")}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${organization.status === "ACTIVE"
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : "bg-slate-100 text-slate-600"
                                                    }`}
                                            >
                                                {organization.status === "ACTIVE"
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {formatDate(organization.createdAt)}
                                        </td>

                                        <td className="px-5 py-4 text-right">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openEditForm(organization)
                                                }
                                                aria-label={`Edit ${organization.name}`}
                                                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                                            >
                                                <Pencil className="h-4 w-4" />
                                                Edit
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default OrganizationsPage;
