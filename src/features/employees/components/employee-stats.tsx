import {
    Users,
    UserCheck,
    UserRoundCheck,
} from "lucide-react";

import { StatCard } from "@/components/common/stat-card";

interface EmployeeStatsProps {
    totalEmployees: number;
    currentPageCount: number;
    selectedCount: number;
}

export const EmployeeStats = ({
    totalEmployees,
    currentPageCount,
    selectedCount,
}: EmployeeStatsProps) => {
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
                title="Total employees"
                value={totalEmployees.toLocaleString("en-IN")}
                description="Across accessible organizations"
                icon={<Users size={19} aria-hidden="true" />}
            />

            <StatCard
                title="Current page"
                value={currentPageCount}
                description="Records on this page"
                icon={<UserCheck size={19} aria-hidden="true" />}
                iconClassName="bg-sky-50 text-sky-600"
            />

            <StatCard
                title="Selected employees"
                value={selectedCount}
                description="Selected on this page"
                icon={<UserRoundCheck size={19} aria-hidden="true" />}
                iconClassName="bg-violet-50 text-violet-600"
            />
        </div>
    );
};