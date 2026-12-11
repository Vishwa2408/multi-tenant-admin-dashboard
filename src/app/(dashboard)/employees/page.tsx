import { Suspense } from "react";

import EmployeeManagement from "@/features/employees/components/employee-management";

const EmployeesPage = () => {
    return (
        <Suspense
            fallback={
                <div className="animate-pulse rounded-2xl bg-slate-100 p-10">
                    Loading employee management...
                </div>
            }
        >
            <EmployeeManagement />
        </Suspense>
    );
};

export default EmployeesPage;
