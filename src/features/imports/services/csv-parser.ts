import Papa from "papaparse";

import type {
    ImportEmployeeRow,
} from "@/features/imports/types/import";

export type EmployeeCsvField = keyof ImportEmployeeRow;

export type CsvColumnMapping = Record<
    EmployeeCsvField,
    string
>;

export type RawCsvRow = Record<string, string>;

export interface CsvParseResult {
    headers: string[];
    rawRows: RawCsvRow[];
    totalRows: number;
}

export const EMPLOYEE_CSV_FIELDS: {
    key: EmployeeCsvField;
    label: string;
}[] = [
        { key: "firstName", label: "First name" },
        { key: "lastName", label: "Last name" },
        { key: "email", label: "Email" },
        { key: "department", label: "Department" },
        { key: "designation", label: "Designation" },
        { key: "role", label: "Role" },
        { key: "status", label: "Status" },
        { key: "joiningDate", label: "Joining date" },
    ];

const normalizeHeader = (header: string): string => {
    return header.trim();
};

const normalizeValue = (value: unknown): string => {
    return String(value ?? "").trim();
};

const normalizeKey = (value: string): string => {
    return value
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
};

const HEADER_ALIASES: Record<EmployeeCsvField, string[]> = {
    firstName: ["firstname", "givenname", "first"],
    lastName: ["lastname", "surname", "familyname", "last"],
    email: ["email", "emailaddress", "workemail"],
    department: ["department", "team", "division"],
    designation: ["designation", "title", "jobtitle", "position"],
    role: ["role", "accessrole", "userrole"],
    status: ["status", "employeestatus", "employmentstatus"],
    joiningDate: ["joiningdate", "startdate", "datejoined", "hiredate"],
};

export const getSuggestedColumnMapping = (
    headers: string[]
): CsvColumnMapping => {
    const mapping = {} as CsvColumnMapping;

    for (const field of EMPLOYEE_CSV_FIELDS) {
        const aliases = HEADER_ALIASES[field.key];

        mapping[field.key] =
            headers.find((header) =>
                aliases.includes(normalizeKey(header))
            ) ?? "";
    }

    return mapping;
};

export const mapEmployeeCsvRows = (
    rawRows: RawCsvRow[],
    mapping: CsvColumnMapping
): ImportEmployeeRow[] => {
    return rawRows.map((row) => ({
        firstName: normalizeValue(row[mapping.firstName]),
        lastName: normalizeValue(row[mapping.lastName]),
        email: normalizeValue(row[mapping.email]).toLowerCase(),
        department: normalizeValue(row[mapping.department]),
        designation: normalizeValue(row[mapping.designation]),
        role: normalizeValue(
            row[mapping.role]
        ).toUpperCase() as ImportEmployeeRow["role"],
        status: normalizeValue(
            row[mapping.status]
        ).toUpperCase() as ImportEmployeeRow["status"],
        joiningDate: normalizeValue(row[mapping.joiningDate]),
    }));
};

export const parseEmployeeCsv = (
    file: File
): Promise<CsvParseResult> => {
    return new Promise((resolve, reject) => {
        const seenHeaders = new Set<string>();
        const duplicateHeaders = new Set<string>();

        Papa.parse<RawCsvRow>(file, {
            header: true,
            skipEmptyLines: "greedy",
            transformHeader: (header) => {
                const normalizedHeader = normalizeHeader(header);
                const key = normalizeKey(normalizedHeader);

                if (key && seenHeaders.has(key)) {
                    duplicateHeaders.add(normalizedHeader);
                } else if (key) {
                    seenHeaders.add(key);
                }

                return normalizedHeader;
            },

            complete: (results) => {

                if (duplicateHeaders.size > 0) {
                    reject(
                        new Error(
                            `Duplicate CSV column headers found: ${Array.from(
                                duplicateHeaders
                            ).join(", ")}. Please keep each column header unique.`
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

                const headers = results.meta.fields ?? [];
                const rawRows = results.data;

                if (headers.length === 0 || rawRows.length === 0) {
                    reject(
                        new Error(
                            "The CSV file contains no employee columns or records."
                        )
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

                resolve({
                    headers,
                    rawRows,
                    totalRows: rawRows.length,
                });
            },

            error: (error) => {
                reject(
                    new Error(`Unable to parse CSV: ${error.message}`)
                );
            },
        });
    });
};
