// import {
//     Users,
//     UserCheck,
//     UserX,
//     Clock,
//     Building2,
//     ArrowUpRight,
//     ArrowRight,
// } from "lucide-react";

// import { redirect } from "next/navigation";
// import Link from "next/link";

// import { getCurrentSession } from "@/lib/server/auth/session";
// import { getDashboardSummary } from "@/lib/server/services/dashboard-service";
// import { getOrganizationById } from "@/lib/server/services/organization-service";

// import type { EmployeeStatus } from "@/types/employee";

// const statusStyles: Record<EmployeeStatus, string> = {
//     ACTIVE: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/10",
//     INACTIVE: "bg-slate-100 text-slate-600 ring-1 ring-slate-500/10",
//     ON_LEAVE: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/10",
// };

// const DashboardPage = async () => {
//     const session = await getCurrentSession();

//     if (!session) {
//         redirect("/login");
//     }

//     const summary = getDashboardSummary(session.user);

//     const organization =
//         session.user.role === "ORG_ADMIN" &&
//             session.user.organizationId
//             ? getOrganizationById(
//                 session.user,
//                 session.user.organizationId
//             )
//             : null;

//     const stats = [
//         {
//             label: "Total Employees",
//             value: summary.totalEmployees,
//             icon: Users,
//             iconStyle: "bg-indigo-50 text-indigo-600",
//             accent: "border-t-indigo-500",
//         },
//         {
//             label: "Active Employees",
//             value: summary.activeEmployees,
//             icon: UserCheck,
//             iconStyle: "bg-emerald-50 text-emerald-600",
//             accent: "border-t-emerald-500",
//         },
//         {
//             label: "Inactive Employees",
//             value: summary.inactiveEmployees,
//             icon: UserX,
//             iconStyle: "bg-slate-100 text-slate-600",
//             accent: "border-t-slate-400",
//         },
//         {
//             label: "On Leave",
//             value: summary.employeesOnLeave,
//             icon: Clock,
//             iconStyle: "bg-amber-50 text-amber-600",
//             accent: "border-t-amber-500",
//         },
//     ];

//     const formattedDate = new Intl.DateTimeFormat("en-IN", {
//         day: "numeric",
//         month: "long",
//         year: "numeric",
//     }).format(new Date());

//     return (
//         <div className="mx-auto max-w-7xl space-y-8">

//             {/* Welcome Section */}
//             <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 px-6 py-8 text-white shadow-lg shadow-indigo-200/50 sm:px-8">
//                 <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
//                 <div className="pointer-events-none absolute -right-4 -top-12 h-52 w-52 rounded-full border border-white/10" />
//                 <div className="pointer-events-none absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-white/5 blur-2xl" />

//                 <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
//                     <div>
//                         <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-indigo-100">
//                             <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
//                             Workspace Overview
//                         </div>

//                         <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
//                             Welcome back, {session.user.name.split(" ")[0]}!
//                         </h1>

//                         <p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100">
//                             Here&apos;s what&apos;s happening in your workspace.
//                             Manage your people and keep track of your workforce.
//                         </p>
//                     </div>

//                     <div className="flex shrink-0 items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-sm">
//                         <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">
//                             <Clock size={20} className="text-white" />
//                         </div>

//                         <div>
//                             <p className="text-xs text-indigo-100">
//                                 Today
//                             </p>
//                             <p className="mt-0.5 text-sm font-semibold text-white">
//                                 {formattedDate}
//                             </p>
//                         </div>
//                     </div>
//                 </div>
//             </section>

//             {/* Organization Admin - My Organization */}
//             {organization && (
//                 <section className="overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm transition hover:shadow-md">
//                     <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
//                         <div className="flex items-center gap-4">
//                             <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
//                                 <Building2 size={26} />
//                             </div>

//                             <div>
//                                 <div className="flex flex-wrap items-center gap-2">
//                                     <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
//                                         My Organization
//                                     </p>

//                                     <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-600/10">
//                                         Your workspace
//                                     </span>
//                                 </div>

//                                 <h2 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900">
//                                     {organization.name}
//                                 </h2>

//                                 <p className="mt-1 text-sm text-slate-500">
//                                     Your organization and employee workspace.
//                                 </p>
//                             </div>
//                         </div>

//                         <div className="hidden h-14 w-px bg-slate-100 sm:block" />

//                         <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
//                             <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm">
//                                 <Users size={20} />
//                             </div>

//                             <div>
//                                 <p className="text-xs text-slate-500">
//                                     Total Employees
//                                 </p>
//                                 <p className="text-lg font-bold text-slate-900">
//                                     {summary.totalEmployees.toLocaleString("en-IN")}
//                                 </p>
//                             </div>
//                         </div>
//                     </div>
//                 </section>
//             )}

//             {/* Employee Statistics */}
//             <section>
//                 <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
//                     <div>
//                         <h2 className="text-lg font-bold tracking-tight text-slate-900">
//                             Employee Overview
//                         </h2>

//                         <p className="mt-1 text-sm text-slate-500">
//                             A quick overview of your employee records.
//                         </p>
//                     </div>

//                     <Link
//                         href="/employees"
//                         className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700 sm:mt-0"
//                     >
//                         Manage employees
//                         <ArrowRight size={15} />
//                     </Link>
//                 </div>

//                 <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
//                     {stats.map((stat) => {
//                         const Icon = stat.icon;

//                         return (
//                             <div
//                                 key={stat.label}
//                                 className={`group rounded-2xl border border-slate-200 border-t-[3px] ${stat.accent} bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/60`}
//                             >
//                                 <div className="flex items-center justify-between">
//                                     <div
//                                         className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.iconStyle}`}
//                                     >
//                                         <Icon size={22} />
//                                     </div>

//                                     <ArrowUpRight
//                                         size={19}
//                                         className="text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-500"
//                                     />
//                                 </div>

//                                 <p className="mt-5 text-sm font-medium text-slate-500">
//                                     {stat.label}
//                                 </p>

//                                 <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
//                                     {stat.value.toLocaleString("en-IN")}
//                                 </p>
//                             </div>
//                         );
//                     })}
//                 </div>
//             </section>

//             {/* Super Admin - Organization Summary */}
//             {session.user.role === "SUPER_ADMIN" && (
//                 <section className="relative overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-white to-violet-50 p-6 shadow-sm">
//                     <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full bg-indigo-100/50 blur-3xl" />

//                     <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
//                         <div className="flex items-center gap-4">
//                             <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
//                                 <Building2 size={26} />
//                             </div>

//                             <div>
//                                 <p className="text-sm font-medium text-indigo-600">
//                                     Platform Overview
//                                 </p>

//                                 <h2 className="mt-1 text-lg font-bold text-slate-900">
//                                     Total Organizations
//                                 </h2>

//                                 <p className="mt-1 text-sm text-slate-500">
//                                     Organizations registered on the platform.
//                                 </p>
//                             </div>
//                         </div>

//                         <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-white/80 px-5 py-3 shadow-sm">
//                             <p className="text-3xl font-bold tracking-tight text-indigo-700">
//                                 {summary.totalOrganizations.toLocaleString("en-IN")}
//                             </p>
//                             <span className="text-xs font-medium text-slate-500">
//                                 Organizations
//                             </span>
//                         </div>
//                     </div>
//                 </section>
//             )}

//             {/* Recent Employees */}
//             <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
//                 <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
//                     <div>
//                         <h2 className="text-lg font-bold tracking-tight text-slate-900">
//                             Recent Employees
//                         </h2>

//                         <p className="mt-1 text-sm text-slate-500">
//                             Recently added employee records.
//                         </p>
//                     </div>

//                     <Link
//                         href="/employees"
//                         className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
//                     >
//                         View all employees
//                         <ArrowRight size={15} />
//                     </Link>
//                 </div>

//                 {summary.recentEmployees.length === 0 ? (
//                     <div className="px-6 py-16 text-center">
//                         <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
//                             <Users size={27} />
//                         </div>

//                         <p className="mt-4 text-sm font-semibold text-slate-700">
//                             No employees found
//                         </p>

//                         <p className="mt-1 text-sm text-slate-400">
//                             Employee records will appear here when available.
//                         </p>
//                     </div>
//                 ) : (
//                     <div className="overflow-x-auto">
//                         <table className="w-full min-w-[750px] text-left text-sm">
//                             <thead className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500">
//                                 <tr>
//                                     <th className="px-6 py-4 font-semibold">
//                                         Employee
//                                     </th>
//                                     <th className="px-6 py-4 font-semibold">
//                                         Department
//                                     </th>
//                                     <th className="px-6 py-4 font-semibold">
//                                         Designation
//                                     </th>
//                                     <th className="px-6 py-4 font-semibold">
//                                         Status
//                                     </th>
//                                     <th className="px-6 py-4 font-semibold">
//                                         Joined
//                                     </th>
//                                 </tr>
//                             </thead>

//                             <tbody className="divide-y divide-slate-100">
//                                 {summary.recentEmployees.map((employee) => (
//                                     <tr
//                                         key={employee.id}
//                                         className="transition-colors duration-150 hover:bg-indigo-50/30"
//                                     >
//                                         <td className="whitespace-nowrap px-6 py-4">
//                                             <div className="flex items-center gap-3">
//                                                 <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-xs font-bold text-indigo-700 ring-1 ring-indigo-100">
//                                                     {employee.firstName.charAt(0)}
//                                                     {employee.lastName.charAt(0)}
//                                                 </div>

//                                                 <div>
//                                                     <p className="font-semibold text-slate-800">
//                                                         {employee.firstName} {employee.lastName}
//                                                     </p>

//                                                     <p className="mt-0.5 text-xs text-slate-400">
//                                                         {employee.email}
//                                                     </p>
//                                                 </div>
//                                             </div>
//                                         </td>

//                                         <td className="whitespace-nowrap px-6 py-4 text-slate-600">
//                                             {employee.department}
//                                         </td>

//                                         <td className="whitespace-nowrap px-6 py-4 text-slate-600">
//                                             {employee.designation}
//                                         </td>

//                                         <td className="whitespace-nowrap px-6 py-4">
//                                             <span
//                                                 className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[employee.status]}`}
//                                             >
//                                                 {employee.status.replace("_", " ")}
//                                             </span>
//                                         </td>

//                                         <td className="whitespace-nowrap px-6 py-4 text-slate-500">
//                                             {new Intl.DateTimeFormat("en-IN", {
//                                                 day: "2-digit",
//                                                 month: "short",
//                                                 year: "numeric",
//                                             }).format(new Date(employee.joiningDate))}
//                                         </td>
//                                     </tr>
//                                 ))}
//                             </tbody>
//                         </table>
//                     </div>
//                 )}
//             </section>
//         </div>
//     );
// };

// export default DashboardPage;



import { redirect } from "next/navigation";

import { getCurrentSession } from "@/lib/server/auth/session";

import DashboardOverview from "@/features/dashboard/components/dashboard-overview";

const DashboardPage = async () => {
    const session = await getCurrentSession();

    if (!session) {
        redirect("/login");
    }

    return <DashboardOverview user={session.user} />;
};

export default DashboardPage;
