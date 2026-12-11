import type { ReactNode } from "react";
interface EmptyStateProps {
    icon?: ReactNode;
    title: string;
    description: string;
    action?: ReactNode;
}

export const EmptyState = ({
    icon,
    title,
    description,
    action,
}: EmptyStateProps) => {
    return (
        <div
            role="status"
            aria-live="polite"
            className="px-6 py-16 text-center"
        >
            {icon && (
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    {icon}
                </div>
            )}

            <h3 className="mt-4 font-semibold text-slate-900">
                {title}
            </h3>

            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                {description}
            </p>

            {action && (
                <div className="mt-4">
                    {action}
                </div>
            )}
        </div>
    );
};