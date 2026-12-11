
import type { Metadata } from "next";

import "./globals.css";

import { QueryProvider } from "@/providers/query-provider";
import { AuthProvider } from "@/providers/auth-provider";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "MultiTenant Admin | Administration Dashboard",
  description:
    "A secure and scalable multi-tenant administration dashboard.",
};

interface RootLayoutProps {
  children: React.ReactNode;
}

const RootLayout = ({
  children,
}: Readonly<RootLayoutProps>) => {
  return (
    <html lang="en">
      <body>
        <QueryProvider>
          <AuthProvider>
            <Suspense
              fallback={
                <div className="flex min-h-screen items-center justify-center">
                  Loading...
                </div>
              }
            >
              {children}
            </Suspense>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
};

export default RootLayout;
