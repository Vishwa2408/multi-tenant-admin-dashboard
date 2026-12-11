import Joi from "joi";

export const organizationSchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required()
        .messages({
            "string.empty": "Organization name is required.",
            "string.min": "Name must contain at least 2 characters.",
            "string.max": "Name cannot exceed 100 characters.",
            "any.required": "Organization name is required.",
        }),

    slug: Joi.string()
        .trim()
        .lowercase()
        .min(2)
        .max(50)
        .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
        .required()
        .messages({
            "string.empty": "Organization slug is required.",
            "string.pattern.base":
                "Use lowercase letters, numbers, and hyphens only.",
            "string.min": "Slug must contain at least 2 characters.",
            "string.max": "Slug cannot exceed 50 characters.",
            "any.required": "Organization slug is required.",
        }),

    email: Joi.string()
        .trim()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
            "string.empty": "Email address is required.",
            "string.email": "Please enter a valid email address.",
            "any.required": "Email address is required.",
        }),

    industry: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required()
        .messages({
            "string.empty": "Industry is required.",
            "string.min": "Industry must contain at least 2 characters.",
            "string.max": "Industry cannot exceed 100 characters.",
            "any.required": "Industry is required.",
        }),

    location: Joi.string()
        .trim()
        .min(2)
        .max(150)
        .required()
        .messages({
            "string.empty": "Location is required.",
            "string.min": "Location must contain at least 2 characters.",
            "string.max": "Location cannot exceed 150 characters.",
            "any.required": "Location is required.",
        }),

    status: Joi.string()
        .valid("ACTIVE", "INACTIVE")
        .required()
        .messages({
            "any.only": "Please select a valid organization status.",
            "any.required": "Organization status is required.",
        }),
});