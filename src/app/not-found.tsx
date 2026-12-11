import Link from "next/link";

const NotFound = () => {
    return (
        <main className="flex min-h-[60vh] items-center justify-center px-6 py-12">
            <section className="w-full max-w-md text-center">
                <p className="text-sm font-semibold tracking-wide text-indigo-600">
                    404
                </p>

                <h1 className="mt-2 text-2xl font-semibold text-slate-900">
                    Page not found
                </h1>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                    The page you are looking for does not exist or may have been moved.
                </p>

                <Link
                    href="/dashboard"
                    className="mt-6 inline-flex rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                >
                    Back to dashboard
                </Link>
            </section>
        </main>
    );
};

export default NotFound;