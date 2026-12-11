"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    LayoutDashboard,
    Users,
    Building2,
    FileSpreadsheet,
    Menu,
    X,
    LogOut,
    ShieldCheck,
    ChevronRight,
} from "lucide-react";

import { useAuthStore } from "@/store/auth-store";
import type { AuthUser } from "@/types/auth";
import { logoutUser } from "@/lib/auth/auth-client";

interface DashboardShellProps {
    children: React.ReactNode;
    user: AuthUser;
}

const DashboardShell = ({
    children,
    user,
}: DashboardShellProps) => {
    const pathname = usePathname();
    const router = useRouter();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const clearAuth = useAuthStore((state) => state.clearAuth);

    const navigationItems = [
        {
            label: "Dashboard",
            href: "/dashboard",
            icon: LayoutDashboard,
            visible: true,
            disabled: false,
        },
        {
            label: "Employees",
            href: "/employees",
            icon: Users,
            visible: true,
            disabled: false,
        },
        {
            label: "Organizations",
            href: "/organizations",
            icon: Building2,
            visible: user.role === "SUPER_ADMIN",
            disabled: false,
        },
        {
            label: "Imports",
            href: "/imports",
            icon: FileSpreadsheet,
            visible: user.role !== "VIEWER",
            disabled: false,
        },
    ];

    const handleLogout = async () => {
        if (isLoggingOut) return;

        setIsLoggingOut(true);

        try {
            await logoutUser();
            clearAuth();
            router.replace("/login");
        } catch {
            setIsLoggingOut(false);
        }
    };

    const closeMobileMenu = () => {
        setIsMobileMenuOpen(false);
    };

    const sidebarContent = (
        <>
            <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500">
                    <ShieldCheck className="h-5 w-5 text-white" />
                </div>

                <div>
                    <p className="text-base font-bold tracking-tight text-white">
                        MultiTenant
                    </p>
                    <p className="text-xs text-slate-400">
                        Admin Console
                    </p>
                </div>
            </div>

            <div className="flex-1 px-3 py-6">
                <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Workspace
                </p>

                <nav className="space-y-1">
                    {navigationItems
                        .filter((item) => item.visible)
                        .map((item) => {
                            const Icon = item.icon;
                            const isActive =
                                pathname === item.href ||
                                pathname.startsWith(`${item.href}/`);

                            if (item.disabled) {
                                return (
                                    <div
                                        key={item.href}
                                        title="Coming soon"
                                        className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-2.5 text-sm text-slate-500 opacity-60"
                                    >
                                        <span className="flex items-center gap-3">
                                            <Icon className="h-5 w-5" />
                                            {item.label}
                                        </span>
                                        <span className="text-[10px] uppercase tracking-wide">
                                            Soon
                                        </span>
                                    </div>
                                );
                            }

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={closeMobileMenu}
                                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${isActive
                                        ? "bg-indigo-500/15 text-indigo-300"
                                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                                        }`}
                                >
                                    <span className="flex items-center gap-3">
                                        <Icon className="h-5 w-5" />
                                        {item.label}
                                    </span>

                                    {isActive && (
                                        <ChevronRight className="h-4 w-4" />
                                    )}
                                </Link>
                            );
                        })}
                </nav>
            </div>

            <div className="border-t border-slate-800 p-4">
                <div className="mb-3 flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-sm font-semibold text-indigo-300">
                        {user.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">
                            {user.name}
                        </p>
                        <p className="truncate text-xs text-slate-400">
                            {user.role.replaceAll("_", " ")}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-50"
                >
                    <LogOut className="h-4 w-4" />
                    {isLoggingOut ? "Signing out..." : "Sign out"}
                </button>
            </div>
        </>
    );

    return (
        <div className="min-h-screen bg-slate-50">
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-slate-950 lg:flex">
                {sidebarContent}
            </aside>

            {isMobileMenuOpen && (
                <button
                    type="button"
                    aria-label="Close navigation"
                    onClick={closeMobileMenu}
                    className="fixed inset-0 z-40 cursor-default bg-slate-950/60 lg:hidden"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-slate-950 transition-transform duration-200 lg:hidden ${isMobileMenuOpen
                    ? "translate-x-0"
                    : "-translate-x-full"
                    }`}
            >
                <div className="absolute right-3 top-4">
                    <button
                        type="button"
                        onClick={closeMobileMenu}
                        aria-label="Close navigation"
                        className="rounded-lg p-2 text-slate-300 hover:bg-slate-800"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {sidebarContent}
            </aside>

            <div className="lg:pl-64">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setIsMobileMenuOpen(true)}
                            aria-label="Open navigation"
                            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                        >
                            <Menu className="h-5 w-5" />
                        </button>

                        <div>
                            <p className="text-sm font-semibold text-slate-800">
                                {navigationItems.find(
                                    (item) =>
                                        item.href === pathname ||
                                        pathname.startsWith(`${item.href}/`)
                                )?.label ?? "Workspace"}
                            </p>
                            <p className="hidden text-xs text-slate-500 sm:block">
                                MultiTenant Admin Console
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="hidden text-right sm:block">
                            <p className="text-sm font-medium text-slate-800">
                                {user.name}
                            </p>
                            <p className="text-xs text-slate-500">
                                {user.email}
                            </p>
                        </div>

                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
                            {user.name.charAt(0).toUpperCase()}
                        </div>
                    </div>
                </header>

                <main className="min-h-[calc(100vh-4rem)] p-4 sm:p-6 lg:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default DashboardShell;