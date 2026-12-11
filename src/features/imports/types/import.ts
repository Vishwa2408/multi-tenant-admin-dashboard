
import type { Employee, EmployeeStatus, EmployeeRole } from "@/types/employee";

export type ImportJobStatus =
    | "READY"
    | "PROCESSING"
    | "COMPLETED"
    | "COMPLETED_WITH_ERRORS"
    | "FAILED"
    | "CANCELLED";

export type ImportRowStatus =
    | "PENDING"
    | "SUCCESS"
    | "FAILED"
    | "SKIPPED";

export interface ImportEmployeeRow {
    firstName: string;
    lastName: string;
    email: string;
    department: string;
    designation: string;
    role: EmployeeRole;
    status: EmployeeStatus;
    joiningDate: string;
}

export interface ImportRowResult {
    rowNumber: number;
    data: ImportEmployeeRow;
    status: ImportRowStatus;
    errors: string[];
    employeeId?: string;
}

export interface ImportJob {
    id: string;
    userId: string;
    organizationId: string;
    status: ImportJobStatus;
    rows: ImportRowResult[];
    total: number;
    successful: number;
    failed: number;
    skipped: number;
    createdAt: string;
    updatedAt: string;
    failureInjected: boolean;
}

export interface ImportSummary {
    id: string;
    status: ImportJobStatus;
    total: number;
    successful: number;
    failed: number;
    skipped: number;
    processed: number;
}
