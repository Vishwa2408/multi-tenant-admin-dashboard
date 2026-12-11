
interface TableSkeletonProps {
    rows?: number;
}

export const TableSkeleton = ({
    rows = 6,
}: TableSkeletonProps) => {
    return (
        <div className="space-y-4 p-5">
            {Array.from({ length: rows }).map((_, index) => (
                <div
                    key={index}
                    className="flex animate-pulse items-center gap-4"
                >
                    <div className="h-4 w-4 rounded bg-slate-200" />

                    <div className="h-10 w-10 rounded-full bg-slate-200" />

                    <div className="flex-1 space-y-2">
                        <div className="h-3 w-36 rounded bg-slate-200" />
                        <div className="h-3 w-48 rounded bg-slate-100" />
                    </div>

                    <div className="h-6 w-20 rounded-full bg-slate-100" />
                </div>
            ))}
        </div>
    );
};
