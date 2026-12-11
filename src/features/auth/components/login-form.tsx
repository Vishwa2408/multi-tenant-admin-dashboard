"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import {
    Eye,
    EyeOff,
    LockKeyhole,
    Mail,
    ArrowRight,
    LoaderCircle,
    ShieldCheck,
} from "lucide-react";

import {
    loginSchema,
    type LoginFormValues,
} from "@/features/auth/schemas/login-schema";

import { useAuthStore } from "@/store/auth-store";

const DEMO_PASSWORD = "MultiTenant@123";

const DEMO_ACCOUNTS = [
    {
        label: "Super Admin",
        email: "aarav.mehta@yopmail.com",
    },
    {
        label: "Organization Admin",
        email: "olivia.bennett@yopmail.com",
    },
    {
        label: "Viewer",
        email: "riya.shah@yopmail.com",
    },
    {
        label: "Organization Admin",
        email: "daniel.kim@yopmail.com",
    },
    {
        label: "Viewer",
        email: "sofia.martinez@yopmail.com",
    },
];

export const LoginForm = () => {
    const router = useRouter();

    const login = useAuthStore((state) => state.login);

    const [showPassword, setShowPassword] = useState(false);
    const [selectedAccount, setSelectedAccount] = useState("");

    const {
        register,
        handleSubmit,
        setValue,
        setError,
        formState: {
            errors,
            isSubmitting,
        },
    } = useForm<LoginFormValues>({
        resolver: joiResolver(loginSchema),
        defaultValues: {
            email: "",
            password: "",
        },
    });

    const handleDemoAccountChange = (email: string) => {
        setSelectedAccount(email);

        if (!email) {
            return;
        }

        setValue("email", email, {
            shouldValidate: true,
        });

        setValue("password", DEMO_PASSWORD, {
            shouldValidate: true,
        });
    };

    const onSubmit = async (values: LoginFormValues) => {
        try {
            await login(values);

            router.replace("/dashboard");
        } catch (error) {
            setError("root.server", {
                message:
                    error instanceof Error
                        ? error.message
                        : "Unable to log in. Please try again.",
            });
        }
    };

    return (
        <div className="w-full max-w-md">
            <div className="mb-8">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
                    <ShieldCheck size={25} />
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                    Welcome back
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                    Sign in to access your administration workspace.
                </p>
            </div>

            <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-5"
            >
                {errors.root?.server?.message && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        {errors.root.server.message}
                    </div>
                )}

                <div>
                    <label
                        htmlFor="email"
                        className="mb-2 block text-sm font-medium text-slate-700"
                    >
                        Email address
                    </label>

                    <div className="relative">
                        <Mail
                            size={18}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            id="email"
                            type="email"
                            autoComplete="username"
                            placeholder="you@company.com"
                            {...register("email")}
                            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                        />
                    </div>

                    {errors.email && (
                        <p className="mt-1.5 text-xs text-red-600">
                            {errors.email.message}
                        </p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="password"
                        className="mb-2 block text-sm font-medium text-slate-700"
                    >
                        Password
                    </label>

                    <div className="relative">
                        <LockKeyhole
                            size={18}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            placeholder="Enter your password"
                            {...register("password")}
                            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                        />

                        <button
                            type="button"
                            onClick={() =>
                                setShowPassword((current) => !current)
                            }
                            aria-label={
                                showPassword ? "Hide password" : "Show password"
                            }
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                        >
                            {showPassword ? (
                                <EyeOff size={18} />
                            ) : (
                                <Eye size={18} />
                            )}
                        </button>
                    </div>

                    {errors.password && (
                        <p className="mt-1.5 text-xs text-red-600">
                            {errors.password.message}
                        </p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {isSubmitting ? (
                        <>
                            <LoaderCircle size={18} className="animate-spin" />
                            Signing in...
                        </>
                    ) : (
                        <>
                            Sign in
                            <ArrowRight size={18} />
                        </>
                    )}
                </button>
            </form>

            <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />

                <span className="text-xs text-slate-400">
                    DEMO ACCESS
                </span>

                <div className="h-px flex-1 bg-slate-200" />
            </div>

            <div>
                <label
                    htmlFor="demo-account"
                    className="mb-2 block text-sm font-medium text-slate-700"
                >
                    Select a demo account
                </label>

                <select
                    id="demo-account"
                    value={selectedAccount}
                    onChange={(event) =>
                        handleDemoAccountChange(event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                >
                    <option value="">
                        Choose a role to continue
                    </option>

                    {DEMO_ACCOUNTS.map((account) => (
                        <option
                            key={account.email}
                            value={account.email}
                        >
                            {account.label} — {account.email}
                        </option>
                    ))}
                </select>

                <p className="mt-2 text-xs text-slate-500">
                    Selecting an account automatically fills its demo credentials.
                </p>
            </div>

            <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
                <ShieldCheck size={14} />
                Secure authentication powered by server-side sessions
            </div>
        </div>
    );
};
