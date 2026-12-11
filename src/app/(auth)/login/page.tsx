import { LoginForm } from "@/features/auth/components/login-form";

const LoginPage = () => {
    return (
        <main className="flex min-h-screen bg-white">
            {/* Left branding section */}
            <section className="hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 p-12 text-white lg:flex">
                <div>
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                            <span className="text-lg font-bold">M</span>
                        </div>

                        <span className="text-lg font-semibold tracking-wide">
                            MultiTenant Admin
                        </span>
                    </div>
                </div>

                <div className="max-w-lg">
                    <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs text-indigo-100">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        Enterprise administration workspace
                    </div>

                    <h2 className="text-5xl font-bold leading-tight tracking-tight">
                        Manage your
                        <span className="block text-indigo-300">
                            workspace.
                        </span>
                        All in one place.
                    </h2>

                    <p className="mt-6 max-w-md text-base leading-7 text-indigo-100/75">
                        A centralized workspace for managing employees,
                        organizations, permissions and business operations.
                    </p>
                </div>

                <p className="text-xs text-indigo-200/60">
                    MultiTenant Admin · Administration Platform
                </p>
            </section>

            {/* Login form section */}
            <section className="flex w-full items-center justify-center px-6 py-12 lg:w-1/2">
                <LoginForm />
            </section>
        </main>
    );
};

export default LoginPage;
