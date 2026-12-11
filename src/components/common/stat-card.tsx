import type { ReactNode } from "react";

interface StatCardProps {
    title: string;
    value: string | number;
    description: string;
    icon: ReactNode;
    iconClassName?: string;
}

export const StatCard = ({
    title,
    value,
    description,
    icon,
    iconClassName = "bg-indigo-50 text-indigo-600",
}: StatCardProps) => {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                    {title}
                </p>

                <div className={`rounded-xl p-2.5 ${iconClassName}`}>
                    {icon}
                </div>
            </div>

            <p className="mt-3 text-3xl font-bold text-slate-900">
                {value}
            </p>

            <p className="mt-1 text-xs text-slate-400">
                {description}
            </p>
        </div>
    );
};
