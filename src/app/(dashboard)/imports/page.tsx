import { redirect } from "next/navigation";

import CsvImport from "@/features/imports/components/csv-import";
import { getCurrentSession } from "@/lib/server/auth/session";
import { listOrganizations } from "@/lib/server/services/organization-service";

const ImportsPage = async () => {
    const session = await getCurrentSession();

    if (!session) {
        redirect("/login");
    }

    if (session.user.role === "VIEWER") {
        redirect("/dashboard");
    }

    const organizations = listOrganizations(session.user);

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    CSV Import
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                    Import employee records in bulk using a CSV file.
                </p>
            </div>

            <CsvImport
                user={session.user}
                organizations={organizations}
            />
        </div>
    );
};

export default ImportsPage;
