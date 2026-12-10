import "server-only";

import type { AuthUser } from "@/types/auth";
import { getDatabase } from "@/lib/server/mock-db/database";

// Demo-only password for all seeded accounts.
// Can be overridden using an environment variable.
const MOCK_PASSWORD =
    process.env.MULTITENANT_DEMO_PASSWORD ?? "MultiTenant@123";

export const authenticateCredentials = (
    email: string,
    password: string
): AuthUser | null => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
        return null;
    }

    // Find the user using the server-side mock database.
    const database = getDatabase();

    const user = database.users.find(
        (item) => item.email.toLowerCase() === normalizedEmail
    );

    // Reject unknown users or incorrect passwords.
    if (!user || password !== MOCK_PASSWORD) {
        return null;
    }

    // Return a copy rather than exposing the database object.
    return { ...user };
};
