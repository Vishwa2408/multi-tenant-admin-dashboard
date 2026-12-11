"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

import { useAuthStore } from "@/store/auth-store";

interface AuthProviderProps {
    children: React.ReactNode;
}

export const AuthProvider = ({
    children,
}: AuthProviderProps) => {
    const initializeAuth = useAuthStore(
        (state) => state.initializeAuth
    );

    const clearAuth = useAuthStore(
        (state) => state.clearAuth
    );

    const hasInitialized = useRef(false);

    const router = useRouter();
    const pathname = usePathname();

    // Restore the existing session once when the provider mounts.
    useEffect(() => {
        if (hasInitialized.current) {
            return;
        }

        hasInitialized.current = true;

        void initializeAuth();
    }, [initializeAuth]);

    // Handle an expired or unauthorized session.
    useEffect(() => {
        const handleSessionExpired = () => {
            clearAuth();

            if (!pathname.startsWith("/login")) {
                const returnTo = encodeURIComponent(pathname);

                router.replace(
                    `/login?reason=session-expired&returnTo=${returnTo}`
                );
            }
        };

        window.addEventListener(
            "app:session-expired",
            handleSessionExpired
        );

        return () => {
            window.removeEventListener(
                "app:session-expired",
                handleSessionExpired
            );
        };
    }, [clearAuth, pathname, router]);

    return <>{children}</>;
};
