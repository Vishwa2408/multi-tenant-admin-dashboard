
interface PaginationProps {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    isLoading?: boolean;
    onPageChange: (page: number) => void;
}

export const Pagination = ({
    page,
    limit,
    total,
    totalPages,
    isLoading = false,
    onPageChange,
}: PaginationProps) => {
    const start = total === 0 ? 0 : (page - 1) * limit + 1;
    const end = Math.min(page * limit, total);

    return (
        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-800">
                    {start}–{end}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-800">
                    {total.toLocaleString("en-IN")}
                </span>{" "}
                employees
            </p>

            <div className="flex items-center gap-2">
                <button
                    type="button"
                    disabled={page <= 1 || isLoading}
                    onClick={() => onPageChange(page - 1)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    Previous
                </button>

                <span className="px-2 text-sm font-medium text-slate-700">
                    Page {page} of {Math.max(totalPages, 1)}
                </span>

                <button
                    type="button"
                    disabled={
                        page >= totalPages ||
                        totalPages === 0 ||
                        isLoading
                    }
                    onClick={() => onPageChange(page + 1)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    Next
                </button>
            </div>
        </div>
    );
};