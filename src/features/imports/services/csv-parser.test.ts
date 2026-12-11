
import { describe, it, expect } from "vitest";

import {
    getSuggestedColumnMapping,
    mapEmployeeCsvRows,
} from "@/features/imports/services/csv-parser";

describe("CSV Import Parser", () => {
    it("suggests mappings for recognized employee headers", () => {
        const headers = [
            "First Name",
            "Last Name",
            "Email",
            "Department",
            "Designation",
            "Role",
            "Status",
            "Joining Date",
        ];

        const mapping = getSuggestedColumnMapping(headers);

        expect(mapping.firstName).toBe("First Name");
        expect(mapping.lastName).toBe("Last Name");
        expect(mapping.email).toBe("Email");
        expect(mapping.joiningDate).toBe("Joining Date");
    });

    it("recognizes alternative employee column names", () => {
        const headers = [
            "Given Name",
            "Surname",
            "Work Email",
            "Team",
            "Job Title",
            "Access Role",
            "Employee Status",
            "Start Date",
        ];

        const mapping = getSuggestedColumnMapping(headers);

        expect(mapping.firstName).toBe("Given Name");
        expect(mapping.lastName).toBe("Surname");
        expect(mapping.email).toBe("Work Email");
        expect(mapping.department).toBe("Team");
    });

    it("maps CSV rows to employee data correctly", () => {
        const rows = [
            {
                "First Name": " Rahul ",
                "Last Name": " Sharma ",
                Email: "RAHUL@EXAMPLE.COM",
                Department: " Engineering ",
                Designation: " Developer ",
                Role: "viewer",
                Status: "active",
                "Joining Date": "2026-01-15",
            },
        ];

        const mapping = {
            firstName: "First Name",
            lastName: "Last Name",
            email: "Email",
            department: "Department",
            designation: "Designation",
            role: "Role",
            status: "Status",
            joiningDate: "Joining Date",
        };

        const result = mapEmployeeCsvRows(rows, mapping);

        expect(result[0]).toEqual({
            firstName: "Rahul",
            lastName: "Sharma",
            email: "rahul@example.com",
            department: "Engineering",
            designation: "Developer",
            role: "VIEWER",
            status: "ACTIVE",
            joiningDate: "2026-01-15",
        });
    });

    it("returns empty strings for unmapped employee fields", () => {
        const result = mapEmployeeCsvRows(
            [{ Email: "rahul@example.com" }],
            {
                firstName: "",
                lastName: "",
                email: "Email",
                department: "",
                designation: "",
                role: "",
                status: "",
                joiningDate: "",
            }
        );

        expect(result[0].firstName).toBe("");
        expect(result[0].email).toBe("rahul@example.com");
        expect(result[0].department).toBe("");
    });
});
