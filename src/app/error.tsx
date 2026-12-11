"use client";

import { RefreshCw } from "lucide-react";

interface GlobalErrorProps {
    error: Error & { digest?: string };
    reset: () => void;
}

const GlobalError = ({ error, reset }: GlobalErrorProps) => {
    const reloadApplication = () => {
        window.location.reload();
    };

    return (
        <html lang="en">
            <body className="bg-slate-50 font-sans text-slate-900">
                <main className="flex min-h-screen items-center justify-center px-6 py-12">
                    <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                        <h1 className="text-xl font-semibold">
                            Application error
                        </h1>

                        <p className="mt-2 text-sm leading-6 text-slate-600">
                            The application encountered an unexpected error.
                            Please try again or reload the application.
                        </p>

                        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                            <button
                                type="button"
                                onClick={reset}
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                            >
                                <RefreshCw size={16} aria-hidden="true" />
                                Try again
                            </button>

                            <button
                                type="button"
                                onClick={reloadApplication}
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                            >
                                <RefreshCw size={16} aria-hidden="true" />
                                Reload application
                            </button>
                        </div>

                        {error.digest && (
                            <p className="mt-5 text-xs text-slate-400">
                                Reference: {error.digest}
                            </p>
                        )}
                    </section>
                </main>
            </body>
        </html>
    );
};

export default GlobalError;
