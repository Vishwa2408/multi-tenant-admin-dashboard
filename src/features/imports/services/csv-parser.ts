
import Papa from "papaparse";

import type {
    ImportEmployeeRow,
} from "@/features/imports/types/import";

export interface CsvParseResult {
    rows: ImportEmployeeRow[];
    errors: string[];
    totalRows: number;
}

const REQUIRED_HEADERS = [
    "firstName",
    "lastName",
    "email",
    "department",
    "designation",
    "role",
    "status",
    "joiningDate",
];

const normalizeHeader = (header: string): string => {
    return header
        .trim()
        .replace(/[\s_-]+(.)?/g, (_, character: string) =>
            character ? character.toUpperCase() : ""
        )
        .replace(/^./, (character) => character.toLowerCase());
};

const normalizeValue = (value: unknown): string => {
    return String(value ?? "").trim();
};

export const parseEmployeeCsv = (
    file: File
): Promise<CsvParseResult> => {
    return new Promise((resolve, reject) => {
        Papa.parse<Record<string, string>>(file, {
            header: true,
            skipEmptyLines: "greedy",
            transformHeader: normalizeHeader,

            complete: (results) => {
                const headers = results.meta.fields ?? [];

                const missingHeaders = REQUIRED_HEADERS.filter(
                    (header) => !headers.includes(header)
                );

                if (missingHeaders.length > 0) {
                    reject(
                        new Error(
                            `Missing required CSV columns: ${missingHeaders.join(", ")}`
                        )
                    );
                    return;
                }

                if (results.errors.length > 0) {
                    const messages = results.errors.map(
                        (error) =>
                            `CSV parsing error at row ${error.row ?? "unknown"}: ${error.message}`
                    );

                    reject(new Error(messages.join("\n")));
                    return;
                }

                const rawRows = results.data;

                if (rawRows.length === 0) {
                    reject(
                        new Error("The CSV file contains no employee records.")
                    );
                    return;
                }

                if (rawRows.length > 10000) {
                    reject(
                        new Error(
                            "A maximum of 10,000 employee rows can be imported."
                        )
                    );
                    return;
                }

                const rows: ImportEmployeeRow[] = rawRows.map((row) => ({
                    firstName: normalizeValue(row.firstName),
                    lastName: normalizeValue(row.lastName),
                    email: normalizeValue(row.email).toLowerCase(),
                    department: normalizeValue(row.department),
                    designation: normalizeValue(row.designation),
                    role: normalizeValue(row.role).toUpperCase() as ImportEmployeeRow["role"],
                    status: normalizeValue(row.status).toUpperCase() as ImportEmployeeRow["status"],
                    joiningDate: normalizeValue(row.joiningDate),
                }));

                resolve({
                    rows,
                    errors: [],
                    totalRows: rows.length,
                });
            },

            error: (error) => {
                reject(new Error(`Unable to parse CSV: ${error.message}`));
            },
        });
    });
};
