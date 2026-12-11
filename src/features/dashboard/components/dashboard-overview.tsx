
"use client";

import Link from "next/link";

import {
    Users,
    UserCheck,
    UserX,
    Clock,
    Building2,
    ArrowUpRight,
    RefreshCw,
} from "lucide-react";

import { useDashboardSummary } from "@/features/dashboard/hooks/dashboard-queries";
import { useAuthStore } from "@/store/auth-store";

import type { AuthUser } from "@/types/auth";
import type { EmployeeStatus } from "@/types/employee";

interface DashboardOverviewProps {
    user: AuthUser;
}

const statusStyles: Record<EmployeeStatus, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-700",
    INACTIVE: "bg-slate-100 text-slate-600",
    ON_LEAVE: "bg-amber-50 text-amber-700",
};

const DashboardOverview = ({ user }: DashboardOverviewProps) => {
    const activeOrganizationId = useAuthStore(
        (state) => state.activeOrganizationId
    );

    const organizationId =
        user.role === "SUPER_ADMIN"
            ? activeOrganizationId
            : undefined;

    const {
        data: summary,
        isLoading,
        isError,
        error,
        refetch,
        isFetching,
    } = useDashboardSummary(organizationId);

    const stats = [
        {
            label: "Total Employees",
            value: summary?.totalEmployees ?? 0,
            icon: Users,
            color: "bg-indigo-50 text-indigo-600",
        },
        {
            label: "Active Employees",
            value: summary?.activeEmployees ?? 0,
            icon: UserCheck,
            color: "bg-emerald-50 text-emerald-600",
        },
        {
            label: "Inactive Employees",
            value: summary?.inactiveEmployees ?? 0,
            icon: UserX,
            color: "bg-slate-100 text-slate-600",
        },
        {
            label: "On Leave",
            value: summary?.employeesOnLeave ?? 0,
            icon: Clock,
            color: "bg-amber-50 text-amber-600",
        },
    ];

    return (
        <div className="mx-auto max-w-7xl space-y-8">
            {/* Welcome section */}
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-sm font-medium text-indigo-600">
                        Overview
                    </p>

                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                        Welcome back, {user.name.split(" ")[0]}!
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Here&apos;s what&apos;s happening in your workspace today.
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-500">
                    {new Intl.DateTimeFormat("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                    }).format(new Date())}
                </div>
            </section>

            {/* Loading state */}
            {isLoading && (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {stats.map((stat) => (
                        <div
                            key={stat.label}
                            className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                        >
                            <div className="h-11 w-11 rounded-xl bg-slate-100" />
                            <div className="mt-5 h-4 w-32 rounded bg-slate-100" />
                            <div className="mt-2 h-8 w-20 rounded bg-slate-100" />
                        </div>
                    ))}
                </div>
            )}

            {/* Error state */}
            {isError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                    <p className="font-medium text-red-800">
                        Unable to load dashboard data.
                    </p>

                    <p className="mt-1 text-sm text-red-600">
                        {error instanceof Error
                            ? error.message
                            : "Something went wrong. Please try again."}
                    </p>

                    <button
                        type="button"
                        onClick={() => refetch()}
                        disabled={isFetching}
                        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <RefreshCw
                            size={15}
                            className={isFetching ? "animate-spin" : ""}
                        />
                        Retry
                    </button>
                </div>
            )}

            {/* Dashboard data */}
            {!isLoading && !isError && summary && (
                <>
                    {/* Employee statistics */}
                    <section>
                        <div className="mb-4">
                            <h2 className="text-base font-semibold text-slate-900">
                                Employee Overview
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                A summary of your employee records.
                            </p>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            {stats.map((stat) => {
                                const Icon = stat.icon;

                                return (
                                    <div
                                        key={stat.label}
                                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div
                                                className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.color}`}
                                            >
                                                <Icon size={21} />
                                            </div>

                                            <ArrowUpRight
                                                size={18}
                                                className="text-slate-300"
                                            />
                                        </div>

                                        <p className="mt-5 text-sm text-slate-500">
                                            {stat.label}
                                        </p>

                                        <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                                            {stat.value.toLocaleString("en-IN")}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Organization summary */}
                    {user.role === "SUPER_ADMIN" && (
                        <section className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                                    <Building2 size={25} />
                                </div>

                                <div>
                                    <p className="text-sm text-indigo-100">
                                        Total Organizations
                                    </p>

                                    <p className="mt-1 text-3xl font-bold">
                                        {summary.totalOrganizations}
                                    </p>
                                </div>
                            </div>

                            <p className="mt-4 text-sm text-indigo-100">
                                Organizations currently registered on the platform.
                            </p>
                        </section>
                    )}

                    {/* Recent employees */}
                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
                            <div>
                                <h2 className="font-semibold text-slate-900">
                                    Recent Employees
                                </h2>

                                <p className="mt-1 text-sm text-slate-500">
                                    Recently added employee records.
                                </p>
                            </div>

                            <Link
                                href="/employees"
                                className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
                            >
                                View all
                            </Link>
                        </div>

                        {summary.recentEmployees.length === 0 ? (
                            <div className="px-6 py-12 text-center">
                                <Users
                                    size={32}
                                    className="mx-auto text-slate-300"
                                />

                                <p className="mt-3 text-sm font-medium text-slate-700">
                                    No employees found
                                </p>

                                <p className="mt-1 text-xs text-slate-400">
                                    Employee records will appear here when available.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                        <tr>
                                            <th className="px-6 py-3 font-medium">
                                                Employee
                                            </th>
                                            <th className="px-6 py-3 font-medium">
                                                Department
                                            </th>
                                            <th className="px-6 py-3 font-medium">
                                                Designation
                                            </th>
                                            <th className="px-6 py-3 font-medium">
                                                Status
                                            </th>
                                            <th className="px-6 py-3 font-medium">
                                                Joined
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-slate-100">
                                        {summary.recentEmployees.map((employee) => (
                                            <tr
                                                key={employee.id}
                                                className="transition hover:bg-slate-50"
                                            >
                                                <td className="whitespace-nowrap px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-600">
                                                            {employee.firstName.charAt(0)}
                                                            {employee.lastName.charAt(0)}
                                                        </div>

                                                        <div>
                                                            <p className="font-medium text-slate-800">
                                                                {employee.firstName} {employee.lastName}
                                                            </p>

                                                            <p className="text-xs text-slate-400">
                                                                {employee.email}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                                                    {employee.department}
                                                </td>

                                                <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                                                    {employee.designation}
                                                </td>

                                                <td className="whitespace-nowrap px-6 py-4">
                                                    <span
                                                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[employee.status]}`}
                                                    >
                                                        {employee.status.replace("_", " ")}
                                                    </span>
                                                </td>

                                                <td className="whitespace-nowrap px-6 py-4 text-slate-500">
                                                    {new Intl.DateTimeFormat("en-IN", {
                                                        day: "2-digit",
                                                        month: "short",
                                                        year: "numeric",
                                                    }).format(new Date(employee.joiningDate))}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
};

export default DashboardOverview;