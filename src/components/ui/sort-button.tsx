
import type { ReactNode } from "react";

import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
} from "lucide-react";

import type { EmployeeSortField } from "@/types/employee";

interface SortButtonProps {
    field: EmployeeSortField;
    sortBy: EmployeeSortField;
    sortOrder: "asc" | "desc";
    children: ReactNode;
    onSort: (field: EmployeeSortField) => void;
}

export const SortButton = ({
    field,
    sortBy,
    sortOrder,
    children,
    onSort,
}: SortButtonProps) => {
    const isActive = sortBy === field;

    return (
        <button
            type="button"
            onClick={() => onSort(field)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 transition hover:text-indigo-600"
        >
            {children}

            {isActive ? (
                sortOrder === "asc" ? (
                    <ArrowUp size={13} aria-hidden="true" />
                ) : (
                    <ArrowDown size={13} aria-hidden="true" />
                )
            ) : (
                <ArrowUpDown size={13} aria-hidden="true" />
            )}
        </button>
    );
};
