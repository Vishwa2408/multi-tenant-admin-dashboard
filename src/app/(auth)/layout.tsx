import { redirect } from "next/navigation";

import { getCurrentSession } from "@/lib/server/auth/session";

// export const instant = false;

interface AuthLayoutProps {
    children: React.ReactNode;
}

const AuthLayout = async ({
    children,
}: AuthLayoutProps) => {
    const session = await getCurrentSession();

    if (session) {
        redirect("/dashboard");
    }

    return <>{children}</>;
};

export default AuthLayout;
