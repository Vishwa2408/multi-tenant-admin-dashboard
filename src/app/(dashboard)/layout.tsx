import { redirect } from "next/navigation";

import DashboardShell from "@/components/layout/dashboard-shell";
import { getCurrentSession } from "@/lib/server/auth/session";

interface DashboardLayoutProps {
    children: React.ReactNode;
}

const DashboardLayout = async ({
    children,
}: DashboardLayoutProps) => {

    const session = await getCurrentSession();

    if (!session) {
        redirect("/login");
    }

    return (
        <DashboardShell user={session.user}>
            {children}
        </DashboardShell>
    );
};

export default DashboardLayout;