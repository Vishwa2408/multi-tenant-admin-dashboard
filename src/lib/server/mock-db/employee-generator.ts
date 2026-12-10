import "server-only";

import type { Employee, EmployeeStatus } from "@/types/employee";
import type { UserRole } from "@/types/auth";

const firstNames = [
    "Aarav", "Riya", "Olivia", "Ethan", "Sofia",
    "Daniel", "Ananya", "Liam", "Isabella", "Arjun",
    "Emma", "Noah", "Priya", "Lucas", "Mia",
    "Kabir", "Ava", "Oliver", "Ishita", "James",
    "Neha", "William", "Zara", "Benjamin", "Meera",
    "Charlotte", "Aditya", "Amelia", "Ryan", "Kavya",
];

const lastNames = [
    "Mehta", "Shah", "Bennett", "Walker", "Martinez",
    "Kim", "Desai", "Anderson", "Rossi", "Patel",
    "Thompson", "Wilson", "Kapoor", "Brown", "Garcia",
    "Malhotra", "Taylor", "Clark", "Sharma", "Davis",
    "Gupta", "Miller", "Fernandez", "Moore", "Joshi",
];

const departments = [
    "Engineering",
    "Product",
    "Design",
    "Human Resources",
    "Finance",
    "Sales",
    "Marketing",
    "Operations",
    "Customer Support",
    "Quality Assurance",
];

const designations = [
    "Software Engineer",
    "Senior Software Engineer",
    "Frontend Developer",
    "Backend Developer",
    "Product Manager",
    "UI/UX Designer",
    "HR Manager",
    "Financial Analyst",
    "Sales Executive",
    "Marketing Specialist",
    "Operations Manager",
    "QA Engineer",
    "Team Lead",
    "Business Analyst",
];

const statuses: EmployeeStatus[] = [
    "ACTIVE",
    "ACTIVE",
    "ACTIVE",
    "ACTIVE",
    "INACTIVE",
    "ON_LEAVE",
];

const roles: UserRole[] = [
    "ORG_ADMIN",
    "VIEWER",
];

const randomItem = <T,>(items: T[]): T =>
    items[Math.floor(Math.random() * items.length)];

const createEmail = (
    firstName: string,
    lastName: string,
    index: number
) => {
    return `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${index}@yopmail.com`;
};

export const generateEmployees = (
    organizationId: string,
    count: number,
    startIndex = 1
): Employee[] => {
    const employees: Employee[] = [];

    for (let i = 0; i < count; i++) {
        const index = startIndex + i;
        const firstName = randomItem(firstNames);
        const lastName = randomItem(lastNames);

        const joiningDate = new Date(
            2020 + Math.floor(Math.random() * 7),
            Math.floor(Math.random() * 12),
            1 + Math.floor(Math.random() * 28)
        ).toISOString();

        const createdAt = new Date(joiningDate).toISOString();

        employees.push({
            id: `emp_${organizationId}_${index}`,
            organizationId,
            firstName,
            lastName,
            email: createEmail(firstName, lastName, index),
            department: randomItem(departments),
            designation: randomItem(designations),
            role: randomItem(roles),
            status: randomItem(statuses),
            joiningDate,
            createdAt,
            updatedAt: createdAt,
            version: 1,
        });
    }

    return employees;
};
