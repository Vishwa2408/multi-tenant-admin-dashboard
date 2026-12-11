"use client";

import {
    AlertCircle,
    CheckCircle2,
    Clock,
    Copy,
    XCircle,
} from "lucide-react";

import type { ImportJob } from "@/features/imports/types/import";

interface CsvPreviewProps {
    job: ImportJob;
}

export const CsvPreview = ({ job }: CsvPreviewProps) => {
    const previewRows = job.rows.slice(0, 10);

    return (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3">
                <div>
                    <h3 className="text-sm font-semibold text-gray-900">
                        Employee records
                    </h3>

                    <p className="mt-0.5 text-xs text-gray-500">
                        Previewing {previewRows.length} of{" "}
                        {job.total.toLocaleString()} rows
                    </p>
                </div>

                <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                    {job.total.toLocaleString()} records
                </span>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                        <tr>
                            <th scope="col" className="px-4 py-3">
                                Row
                            </th>
                            <th scope="col" className="px-4 py-3">
                                Employee
                            </th>
                            <th scope="col" className="px-4 py-3">
                                Email
                            </th>
                            <th scope="col" className="px-4 py-3">
                                Department
                            </th>
                            <th scope="col" className="px-4 py-3">
                                Role
                            </th>
                            <th scope="col" className="px-4 py-3">
                                Status
                            </th>
                            <th scope="col" className="px-4 py-3">
                                Validation
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                        {previewRows.map((row) => (
                            <tr
                                key={row.rowNumber}
                                className="align-top hover:bg-gray-50"
                            >
                                <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                                    {row.rowNumber}
                                </td>

                                <td className="px-4 py-3 font-medium text-gray-900">
                                    {row.data.firstName}{" "}
                                    {row.data.lastName}
                                </td>

                                <td className="px-4 py-3 text-gray-600">
                                    {row.data.email}
                                </td>

                                <td className="px-4 py-3 text-gray-600">
                                    {row.data.department}
                                </td>

                                <td className="px-4 py-3 text-gray-600">
                                    {row.data.role}
                                </td>

                                <td className="px-4 py-3 text-gray-600">
                                    {row.data.status}
                                </td>

                                <td className="px-4 py-3">
                                    {row.status === "FAILED" && (
                                        <div className="min-w-44 space-y-1">
                                            <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600">
                                                <AlertCircle size={14} />
                                                {row.errors.length} error(s)
                                            </span>

                                            {row.errors.map(
                                                (error, index) => (
                                                    <p
                                                        key={`${row.rowNumber}-${index}`}
                                                        className="text-xs text-red-600"
                                                    >
                                                        {error}
                                                    </p>
                                                )
                                            )}
                                        </div>
                                    )}

                                    {row.status === "SUCCESS" && (
                                        <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600">
                                            <CheckCircle2 size={14} />
                                            Imported
                                        </span>
                                    )}

                                    {row.status === "PENDING" && (
                                        <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                                            <Clock size={14} />
                                            Ready
                                        </span>
                                    )}

                                    {row.status === "SKIPPED" && (
                                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                                            <XCircle size={14} />
                                            Skipped
                                        </span>
                                    )}

                                    {row.status === "DUPLICATE" && (
                                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                                            <Copy size={14} />
                                            Duplicate email
                                        </span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {job.total > 10 && (
                <div className="border-t border-gray-100 px-4 py-3 text-xs text-gray-500">
                    Showing the first 10 records. All{" "}
                    {job.total.toLocaleString()} records are included in
                    this import.
                </div>
            )}
        </div>
    );
};
