"use client";

import {
    AlertCircle,
    CheckCircle2,
    Loader2,
    Play,
    RefreshCw,
    RotateCcw,
    X,
} from "lucide-react";

import type { ImportJob } from "@/features/imports/types/import";

interface ImportProgressProps {
    job: ImportJob;
    isStarting: boolean;
    isCancelling: boolean;
    isRetrying: boolean;
    onStart: () => void;
    onCancel: () => void;
    onRetry: () => void;
    onNewImport: () => void;
}

interface SummaryCardProps {
    label: string;
    value: number;
}

const SummaryCard = ({ label, value }: SummaryCardProps) => (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-gray-900">
            {value.toLocaleString()}
        </p>
    </div>
);

export const ImportProgress = ({
    job,
    isStarting,
    isCancelling,
    isRetrying,
    onStart,
    onCancel,
    onRetry,
    onNewImport,
}: ImportProgressProps) => {
    const isProcessing = job.status === "PROCESSING";

    const isCompleted =
        job.status === "COMPLETED" ||
        job.status === "COMPLETED_WITH_ERRORS";

    const isCancelled = job.status === "CANCELLED";
    const isReady = job.status === "READY";
    const isActionInProgress =
        isStarting || isCancelling || isRetrying;

    const hasRetryableRows = job.rows.some(
        (row) =>
            row.status === "FAILED" ||
            row.status === "PENDING"
    );

    const hasImportIssues =
        job.failed > 0 || job.duplicates > 0;

    const processed =
        job.successful +
        job.failed +
        job.skipped +
        job.duplicates;

    const progress =
        job.total > 0
            ? Math.min(
                100,
                Math.round((processed / job.total) * 100)
            )
            : 0;

    const statusLabel = job.status.replaceAll("_", " ");

    return (
        <div className="space-y-4" aria-live="polite">
            {/* Status header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="font-semibold text-gray-900">
                        Import progress
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                        {processed.toLocaleString()} of{" "}
                        {job.total.toLocaleString()} records processed
                    </p>
                </div>

                <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${isCompleted
                        ? "bg-green-50 text-green-700"
                        : isCancelled
                            ? "bg-amber-50 text-amber-700"
                            : job.status === "FAILED"
                                ? "bg-red-50 text-red-700"
                                : "bg-blue-50 text-blue-700"
                        }`}
                >
                    {statusLabel}
                </span>
            </div>

            {/* Summary cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <SummaryCard label="Total" value={job.total} />
                <SummaryCard
                    label="Successful"
                    value={job.successful}
                />
                <SummaryCard label="Failed" value={job.failed} />
                <SummaryCard label="Skipped" value={job.skipped} />
                <SummaryCard
                    label="Duplicates"
                    value={job.duplicates}
                />
            </div>

            {/* Progress bar */}
            <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-4">
                <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-700">
                        Processing progress
                    </span>

                    <span className="font-medium tabular-nums text-gray-600">
                        {progress}%
                    </span>
                </div>

                <div
                    className="h-2.5 overflow-hidden rounded-full bg-gray-100"
                    role="progressbar"
                    aria-label="Employee import progress"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                >
                    <div
                        className="h-full rounded-full bg-blue-600 transition-all duration-300"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                <p className="text-xs text-gray-500">
                    {processed.toLocaleString()} /{" "}
                    {job.total.toLocaleString()} rows
                </p>
            </div>

            {/* Processing message */}
            {isProcessing && (
                <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700">
                    <Loader2 size={17} className="animate-spin" />
                    Import is running. You can cancel it at any time.
                </div>
            )}

            {/* Successful completion */}
            {isCompleted && !hasImportIssues && (
                <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                    <CheckCircle2 size={18} className="shrink-0" />

                    <div>
                        <p className="font-medium">
                            Import completed successfully.
                        </p>

                        <p className="mt-1 text-xs">
                            All employee records were imported.
                        </p>
                    </div>
                </div>
            )}

            {/* Partial completion */}
            {isCompleted && hasImportIssues && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                    <AlertCircle size={18} className="shrink-0" />

                    <div>
                        <p className="font-medium">
                            Import completed with errors.
                        </p>

                        <p className="mt-1 text-xs">
                            {job.successful} rows imported,{" "}
                            {job.failed} failed, and{" "}
                            {job.duplicates} duplicate emails skipped.
                        </p>
                    </div>
                </div>
            )}

            {/* Cancelled */}
            {isCancelled && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                    Import cancelled. Successfully imported employees
                    have been retained.
                </div>
            )}

            {/* Failed */}
            {job.status === "FAILED" && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    Import processing stopped unexpectedly. Review the
                    row results before retrying.
                </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap justify-end gap-3">
                {isReady && (
                    <button
                        type="button"
                        onClick={onStart}
                        disabled={isActionInProgress}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isStarting ? (
                            <Loader2
                                size={17}
                                className="animate-spin"
                            />
                        ) : (
                            <Play size={17} />
                        )}
                        Start import
                    </button>
                )}

                {isProcessing && (
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isActionInProgress}
                        className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isCancelling ? (
                            <Loader2
                                size={17}
                                className="animate-spin"
                            />
                        ) : (
                            <X size={17} />
                        )}
                        Cancel import
                    </button>
                )}

                {(isCompleted ||
                    isCancelled ||
                    job.status === "FAILED") &&
                    hasRetryableRows && (
                        <button
                            type="button"
                            onClick={onRetry}
                            disabled={isRetrying}
                            className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isRetrying ? (
                                <Loader2
                                    size={17}
                                    className="animate-spin"
                                />
                            ) : (
                                <RotateCcw size={17} />
                            )}
                            Retry failed rows
                        </button>
                    )}

                {(isCompleted ||
                    isCancelled ||
                    job.status === "FAILED") && (
                        <button
                            type="button"
                            onClick={onNewImport}
                            disabled={isRetrying}
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <RefreshCw size={16} />
                            New import
                        </button>
                    )}
            </div>
        </div>
    );
};
