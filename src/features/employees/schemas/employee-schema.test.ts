
import { describe, it, expect } from "vitest";

import {
    createEmployeeSchema,
    updateEmployeeSchema,
} from "@/features/employees/schemas/employee-schema";

const validEmployeeInput = {
    firstName: "Rahul",
    lastName: "Sharma",
    email: "rahul.sharma@example.com",
    department: "Engineering",
    designation: "Frontend Developer",
    role: "VIEWER",
    status: "ACTIVE",
    joiningDate: "2026-01-15",
};

describe("Employee Schema Validation", () => {
    describe("Create Employee", () => {
        it("accepts valid employee data", () => {
            const { error } =
                createEmployeeSchema.validate(validEmployeeInput);

            expect(error).toBeUndefined();
        });

        it("rejects missing required fields", () => {
            const { error } = createEmployeeSchema.validate({
                ...validEmployeeInput,
                firstName: undefined,
            });

            expect(error).toBeDefined();
        });

        it("rejects invalid email addresses", () => {
            const { error } = createEmployeeSchema.validate({
                ...validEmployeeInput,
                email: "invalid-email",
            });

            expect(error).toBeDefined();
        });

        it("rejects Super Admin as an employee role", () => {
            const { error } = createEmployeeSchema.validate({
                ...validEmployeeInput,
                role: "SUPER_ADMIN",
            });

            expect(error).toBeDefined();
        });

        it("rejects invalid employee status", () => {
            const { error } = createEmployeeSchema.validate({
                ...validEmployeeInput,
                status: "PENDING",
            });

            expect(error).toBeDefined();
        });

        it("rejects invalid joining date format", () => {
            const { error } = createEmployeeSchema.validate({
                ...validEmployeeInput,
                joiningDate: "15-01-2026",
            });

            expect(error).toBeDefined();
        });

        it("rejects unexpected fields", () => {
            const { error } = createEmployeeSchema.validate({
                ...validEmployeeInput,
                unexpectedField: "value",
            });

            expect(error).toBeDefined();
        });
    });

    describe("Update Employee", () => {
        it("accepts a valid partial employee update", () => {
            const { error } = updateEmployeeSchema.validate({
                firstName: "Aarav",
                expectedVersion: 1,
            });

            expect(error).toBeUndefined();
        });

        it("requires an expected employee version", () => {
            const { error } = updateEmployeeSchema.validate({
                firstName: "Aarav",
            });

            expect(error).toBeDefined();
        });

        it("rejects an update without employee fields", () => {
            const { error } = updateEmployeeSchema.validate({
                expectedVersion: 1,
            });

            expect(error).toBeDefined();
        });

        it("rejects an invalid employee version", () => {
            const { error } = updateEmployeeSchema.validate({
                firstName: "Aarav",
                expectedVersion: 0,
            });

            expect(error).toBeDefined();
        });
    });
});