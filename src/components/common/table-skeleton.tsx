interface TableSkeletonProps {
    rows?: number;
}

export const TableSkeleton = ({
    rows = 6,
}: TableSkeletonProps) => {
    return (
        <div
            role="status"
            aria-label="Loading employees"
            className="w-full overflow-hidden"
        >
            <div className="space-y-4 p-5">
                {/* Table header skeleton */}
                <div className="flex items-center gap-6 border-b border-slate-100 pb-4">
                    <div className="h-4 w-4 rounded bg-slate-200" />

                    <div className="h-3 w-32 rounded bg-slate-200" />
                    <div className="h-3 w-40 rounded bg-slate-200" />
                    <div className="h-3 w-28 rounded bg-slate-200" />
                    <div className="h-3 w-32 rounded bg-slate-200" />
                    <div className="h-3 w-20 rounded bg-slate-200" />
                </div>

                {/* Table rows skeleton */}
                {Array.from({ length: rows }).map((_, index) => (
                    <div
                        key={index}
                        className="flex animate-pulse items-center gap-6 border-b border-slate-50 py-3 last:border-0"
                    >
                        <div className="h-4 w-4 shrink-0 rounded bg-slate-200" />

                        <div className="h-8 w-32 shrink-0 rounded bg-slate-100" />

                        <div className="h-3 w-40 shrink-0 rounded bg-slate-100" />

                        <div className="h-3 w-28 shrink-0 rounded bg-slate-100" />

                        <div className="h-3 w-32 shrink-0 rounded bg-slate-100" />

                        <div className="h-6 w-20 shrink-0 rounded-full bg-slate-100" />
                    </div>
                ))}
            </div>

            <span className="sr-only">Loading employees...</span>
        </div>
    );
};