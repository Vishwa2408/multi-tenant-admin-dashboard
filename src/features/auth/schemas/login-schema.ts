import Joi from "joi";

export interface LoginFormValues {
    email: string;
    password: string;
}

export const loginSchema = Joi.object<LoginFormValues>({
    email: Joi.string()
        .trim()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
            "string.empty": "Email address is required.",
            "string.email": "Please enter a valid email address.",
            "any.required": "Email address is required.",
        }),

    password: Joi.string()
        .min(8)
        .required()
        .messages({
            "string.empty": "Password is required.",
            "string.min": "Password must contain at least 8 characters.",
            "any.required": "Password is required.",
        }),
});
