import Joi from "joi";

import type {
    CreateEmployeeInput,
    UpdateEmployeeInput,
} from "@/types/employee";

// Shared validation rules.
// Required/optional presence is applied separately in each schema.

const firstNameRule = Joi.string()
    .trim()
    .min(2)
    .max(50)
    .messages({
        "string.empty": "First name is required.",
        "string.min": "First name must contain at least 2 characters.",
        "string.max": "First name cannot exceed 50 characters.",
    });

const lastNameRule = Joi.string()
    .trim()
    .min(2)
    .max(50)
    .messages({
        "string.empty": "Last name is required.",
        "string.min": "Last name must contain at least 2 characters.",
        "string.max": "Last name cannot exceed 50 characters.",
    });

const emailRule = Joi.string()
    .trim()
    .lowercase()
    .email({ tlds: { allow: false } })
    .messages({
        "string.empty": "Email address is required.",
        "string.email": "Please enter a valid email address.",
    });

const departmentRule = Joi.string()
    .trim()
    .min(2)
    .max(80);

const designationRule = Joi.string()
    .trim()
    .min(2)
    .max(80);

const roleRule = Joi.string()
    .valid("ORG_ADMIN", "VIEWER");

const statusRule = Joi.string()
    .valid("ACTIVE", "INACTIVE", "ON_LEAVE");

const joiningDateRule = Joi.string()
    .trim()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .custom((value, helpers) => {
        const [year, month, day] = value.split("-").map(Number);

        const date = new Date(Date.UTC(year, month - 1, day));

        const isValidDate =
            date.getUTCFullYear() === year &&
            date.getUTCMonth() === month - 1 &&
            date.getUTCDate() === day;

        if (!isValidDate) {
            return helpers.error("date.invalid");
        }

        return value;
    })
    .messages({
        "string.pattern.base":
            "Joining date must use YYYY-MM-DD format.",
        "date.invalid":
            "Please provide a valid joining date.",
    });

// Create employee validation.
export const createEmployeeSchema =
    Joi.object<CreateEmployeeInput>({
        firstName: firstNameRule.required(),
        lastName: lastNameRule.required(),
        email: emailRule.required(),
        department: departmentRule.required(),
        designation: designationRule.required(),
        role: roleRule.required(),
        status: statusRule.required(),
        joiningDate: joiningDateRule.required(),
        organizationId: Joi.string().allow("").optional(),
    })
        .unknown(false)
        .required();

// Update employee validation.
export const updateEmployeeSchema =
    Joi.object<UpdateEmployeeInput>({
        firstName: firstNameRule.optional(),
        lastName: lastNameRule.optional(),
        email: emailRule.optional(),
        department: departmentRule.optional(),
        designation: designationRule.optional(),
        role: roleRule.optional(),
        status: statusRule.optional(),
        joiningDate: joiningDateRule.optional(),
        expectedVersion: Joi.number()
            .integer()
            .min(1)
            .required()
            .messages({
                "any.required": "Employee version is required.",
                "number.base": "Employee version must be a number.",
                "number.min": "Invalid employee version.",
            }),
    })
        .or(
            "firstName",
            "lastName",
            "email",
            "department",
            "designation",
            "role",
            "status",
            "joiningDate"
        )
        .unknown(false)
        .required()
        .messages({
            "object.missing":
                "Provide at least one employee field to update.",
        });