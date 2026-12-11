"use client";

import { useMemo, useState, type ChangeEvent } from "react";

import {
    FileSpreadsheet,
    Upload,
    X,
    Loader2,
    AlertCircle,
} from "lucide-react";

import {
    EMPLOYEE_CSV_FIELDS,
    getSuggestedColumnMapping,
    mapEmployeeCsvRows,
    parseEmployeeCsv,
    type CsvColumnMapping,
    type RawCsvRow,
} from "@/features/imports/services/csv-parser";

import {
    useCreateImport,
    useImportProgress,
    useProcessImport,
    useCancelImport,
    useRetryImport,
} from "@/features/imports/hooks/import-queries";

import { CsvPreview } from "@/features/imports/components/csv-preview";
import { ImportProgress } from "@/features/imports/components/import-progress";

import type { AuthUser } from "@/types/auth";
import type { Organization } from "@/types/organization";

interface CsvImportProps {
    user: AuthUser;
    organizations: Organization[];
}

const CsvImport = ({
    user,
    organizations,
}: CsvImportProps) => {
    const [file, setFile] = useState<File | null>(null);
    const [rawRows, setRawRows] = useState<RawCsvRow[]>([]);
    const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
    const [columnMapping, setColumnMapping] =
        useState<CsvColumnMapping | null>(null);

    const rows = useMemo(
        () =>
            rawRows.length > 0 && columnMapping
                ? mapEmployeeCsvRows(rawRows, columnMapping)
                : [],
        [rawRows, columnMapping]
    );

    const [organizationId, setOrganizationId] = useState(
        user.organizationId ?? ""
    );

    const [jobId, setJobId] = useState<string>();
    const [parseError, setParseError] = useState("");
    const [isParsing, setIsParsing] = useState(false);

    const createImportMutation = useCreateImport();
    const processImportMutation = useProcessImport();
    const cancelImportMutation = useCancelImport();
    const retryImportMutation = useRetryImport();

    const {
        data: job,
        isLoading: isJobLoading,
        isError: isJobError,
        error: jobError,
        refetch: refetchJob,
    } = useImportProgress(jobId);

    const isSuperAdmin = user.role === "SUPER_ADMIN";

    const resetImport = () => {
        setFile(null);
        setRawRows([]);
        setCsvHeaders([]);
        setColumnMapping(null);
        setJobId(undefined);
        setParseError("");
        setIsParsing(false);
    };

    const handleFileChange = async (
        event: ChangeEvent<HTMLInputElement>
    ) => {
        const input = event.currentTarget;
        const selectedFile = input.files?.[0];

        // Allow selecting the same file again later.
        input.value = "";

        if (!selectedFile) {
            return;
        }

        resetImport();
        setFile(selectedFile);

        if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
            setParseError("Please select a valid CSV file.");
            return;
        }

        if (selectedFile.size > 10 * 1024 * 1024) {
            setParseError("File size cannot exceed 10 MB.");
            return;
        }

        setIsParsing(true);

        try {
            const result = await parseEmployeeCsv(selectedFile);

            setCsvHeaders(result.headers);
            setRawRows(result.rawRows);
            setColumnMapping(
                getSuggestedColumnMapping(result.headers)
            );
        } catch (error) {
            setParseError(
                error instanceof Error
                    ? error.message
                    : "Unable to read the CSV file."
            );
        } finally {
            setIsParsing(false);
        }
    };

    const handleCreatePreview = async () => {
        if (rows.length === 0) {
            setParseError(
                "Please select a CSV file containing employee rows."
            );
            return;
        }

        if (isSuperAdmin && !organizationId) {
            setParseError("Please select an organization.");
            return;
        }

        setParseError("");

        try {
            const result = await createImportMutation.mutateAsync({
                rows,
                ...(isSuperAdmin ? { organizationId } : {}),
            });

            setJobId(result.id);
        } catch (error) {
            setParseError(
                error instanceof Error
                    ? error.message
                    : "Unable to create import preview."
            );
        }
    };

    const handleStartImport = async () => {
        if (!jobId) {
            return;
        }

        setParseError("");

        try {
            await processImportMutation.mutateAsync(jobId);
        } catch (error) {
            setParseError(
                error instanceof Error
                    ? error.message
                    : "Unable to start import."
            );
        }
    };

    const handleCancelImport = async () => {
        if (!jobId) {
            return;
        }

        setParseError("");

        try {
            await cancelImportMutation.mutateAsync(jobId);
        } catch (error) {
            setParseError(
                error instanceof Error
                    ? error.message
                    : "Unable to cancel import."
            );
        }
    };

    const handleRetryImport = async () => {
        if (!jobId) {
            return;
        }

        setParseError("");

        try {
            await retryImportMutation.mutateAsync(jobId);
            await processImportMutation.mutateAsync(jobId);
        } catch (error) {
            setParseError(
                error instanceof Error
                    ? error.message
                    : "Unable to retry failed rows."
            );
        }
    };

    const isBusy =
        createImportMutation.isPending ||
        processImportMutation.isPending ||
        cancelImportMutation.isPending ||
        retryImportMutation.isPending;

    if (user.role === "VIEWER") {
        return (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
                You do not have permission to import employees.
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h2 className="text-xl font-semibold text-gray-900">
                    Import employees
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                    Upload a CSV file to import multiple employees at once.
                </p>
            </div>

            {/* Organization selector for Super Admin */}
            {isSuperAdmin && !jobId && (
                <div className="max-w-md space-y-2">
                    <label
                        htmlFor="import-organization"
                        className="block text-sm font-medium text-gray-700"
                    >
                        Organization
                    </label>

                    <select
                        id="import-organization"
                        value={organizationId}
                        onChange={(event) =>
                            setOrganizationId(event.target.value)
                        }
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                        <option value="">Select organization</option>

                        {organizations.map((organization) => (
                            <option
                                key={organization.id}
                                value={organization.id}
                            >
                                {organization.name}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {/* Upload area */}
            {!jobId && (
                <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                        <Upload size={26} />
                    </div>

                    <h3 className="mt-4 font-medium text-gray-900">
                        Upload your employee CSV
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                        Select a CSV file up to 10 MB and 10,000 rows.
                    </p>

                    <label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700">
                        <FileSpreadsheet size={17} />
                        Choose CSV file

                        <input
                            type="file"
                            accept=".csv,text/csv"
                            onChange={handleFileChange}
                            disabled={isParsing || isBusy}
                            className="hidden"
                        />
                    </label>

                    <p className="mt-3 text-xs text-gray-400">
                        Supported format: .csv
                    </p>
                </div>
            )}

            {/* Selected file */}
            {file && !jobId && (
                <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="rounded-lg bg-green-50 p-2 text-green-600">
                            <FileSpreadsheet size={22} />
                        </div>

                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-gray-900">
                                {file.name}
                            </p>

                            <p className="text-xs text-gray-500">
                                {(file.size / 1024).toFixed(1)} KB
                                {rows.length > 0 &&
                                    ` · ${rows.length.toLocaleString()} employee rows`}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={resetImport}
                        disabled={isBusy}
                        aria-label="Remove selected file"
                        className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                    >
                        <X size={18} />
                    </button>
                </div>
            )}

            {/* Parsing state */}
            {isParsing && (
                <div className="flex items-center gap-2 text-sm text-blue-600">
                    <Loader2 size={17} className="animate-spin" />
                    Reading CSV file...
                </div>
            )}

            {/* Error message */}
            {parseError && (
                <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                    <AlertCircle
                        size={18}
                        className="mt-0.5 shrink-0"
                    />

                    <p className="whitespace-pre-line">{parseError}</p>
                </div>
            )}

            {/* CSV column mapping */}
            {!jobId && rawRows.length > 0 && columnMapping && (
                <section className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="mb-4">
                        <h3 className="text-sm font-semibold text-gray-900">
                            Map CSV columns
                        </h3>

                        <p className="mt-1 text-xs text-gray-500">
                            Match each employee field to the corresponding
                            column in your file. Suggested matches are
                            selected automatically.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {EMPLOYEE_CSV_FIELDS.map((field) => (
                            <label
                                key={field.key}
                                className="block space-y-1.5"
                            >
                                <span className="text-xs font-medium text-gray-700">
                                    {field.label}
                                </span>

                                <select
                                    value={columnMapping[field.key]}
                                    onChange={(event) =>
                                        setColumnMapping((current) =>
                                            current
                                                ? {
                                                    ...current,
                                                    [field.key]:
                                                        event.target.value,
                                                }
                                                : current
                                        )
                                    }
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                >
                                    <option value="">
                                        Select CSV column
                                    </option>

                                    {csvHeaders.map((header) => (
                                        <option
                                            key={header}
                                            value={header}
                                        >
                                            {header}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        ))}
                    </div>

                    <p className="mt-3 text-xs text-gray-500">
                        {rows.length.toLocaleString()} rows ready to preview.
                        Unmapped fields will be reported by row validation.
                    </p>
                </section>
            )}

            {/* Generate preview */}
            {!jobId && rows.length > 0 && (
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={handleCreatePreview}
                        disabled={
                            isBusy ||
                            isParsing ||
                            (isSuperAdmin && !organizationId)
                        }
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {createImportMutation.isPending ? (
                            <Loader2
                                size={17}
                                className="animate-spin"
                            />
                        ) : (
                            <FileSpreadsheet size={17} />
                        )}

                        Generate preview
                    </button>
                </div>
            )}

            {/* Import job */}
            {jobId && isJobLoading && !job && (
                <div className="flex items-center gap-2 rounded-lg border border-gray-200 p-5 text-sm text-gray-600">
                    <Loader2 size={18} className="animate-spin" />
                    Loading import preview...
                </div>
            )}

            {jobId && isJobError && !job && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
                    <p className="text-sm text-red-700">
                        {jobError instanceof Error
                            ? jobError.message
                            : "Unable to load import details."}
                    </p>

                    <button
                        type="button"
                        onClick={() => refetchJob()}
                        className="text-sm font-medium text-blue-700 hover:underline"
                    >
                        Retry loading
                    </button>
                </div>
            )}

            {job && (
                <div className="space-y-5">
                    <ImportProgress
                        job={job}
                        isStarting={processImportMutation.isPending}
                        isCancelling={cancelImportMutation.isPending}
                        isRetrying={retryImportMutation.isPending}
                        onStart={handleStartImport}
                        onCancel={handleCancelImport}
                        onRetry={handleRetryImport}
                        onNewImport={resetImport}
                    />

                    <CsvPreview job={job} />
                </div>
            )}
        </div>
    );
};

export default CsvImport;
