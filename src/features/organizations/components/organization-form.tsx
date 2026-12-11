"use client";

import { joiResolver } from "@hookform/resolvers/joi";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import {
    Building2,
    Loader2,
    Save,
} from "lucide-react";

import FormField from "@/components/ui/form-field";
import { ApiError } from "@/lib/api/client";

import {
    useCreateOrganization,
    useUpdateOrganization,
} from "@/features/organizations/services/hooks/organization-queries";

import { organizationSchema } from "@/features/organizations/schemas/organization-schema";

import type {
    Organization,
    CreateOrganizationInput,
    UpdateOrganizationInput,
} from "@/types/organization";

interface OrganizationFormProps {
    organization?: Organization;
    onSuccess: (organization: Organization) => void;
    onCancel: () => void;
}

type OrganizationFormValues = CreateOrganizationInput;

const inputClassName =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const OrganizationForm = ({
    organization,
    onSuccess,
    onCancel,
}: OrganizationFormProps) => {
    const isEditMode = Boolean(organization);

    const createMutation = useCreateOrganization();
    const updateMutation = useUpdateOrganization();

    const isSubmitting =
        createMutation.isPending || updateMutation.isPending;

    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: {
            errors,
            isDirty,
        },
    } = useForm<OrganizationFormValues>({
        resolver: joiResolver(organizationSchema),
        defaultValues: {
            name: organization?.name ?? "",
            slug: organization?.slug ?? "",
            email: organization?.email ?? "",
            industry: organization?.industry ?? "",
            location: organization?.location ?? "",
            status: organization?.status ?? "ACTIVE",
        },
    });

    // Reset form values when switching organizations.
    useEffect(() => {
        reset({
            name: organization?.name ?? "",
            slug: organization?.slug ?? "",
            email: organization?.email ?? "",
            industry: organization?.industry ?? "",
            location: organization?.location ?? "",
            status: organization?.status ?? "ACTIVE",
        });
    }, [organization, reset]);

    const onSubmit = async (values: OrganizationFormValues) => {
        try {
            if (isEditMode && organization) {
                const input: UpdateOrganizationInput = {
                    name: values.name,
                    slug: values.slug,
                    email: values.email,
                    industry: values.industry,
                    location: values.location,
                    status: values.status,
                };

                const updatedOrganization =
                    await updateMutation.mutateAsync({
                        organizationId: organization.id,
                        input,
                    });

                onSuccess(updatedOrganization);
                return;
            }

            const input: CreateOrganizationInput = {
                name: values.name,
                slug: values.slug,
                email: values.email,
                industry: values.industry,
                location: values.location,
                status: values.status,
            };

            const createdOrganization =
                await createMutation.mutateAsync(input);

            onSuccess(createdOrganization);
        } catch (error) {
            const message =
                error instanceof ApiError
                    ? error.message
                    : "Unable to save organization. Please try again.";

            setError("root.server", {
                type: "server",
                message,
            });
        }
    };

    const handleCancel = () => {
        if (
            isDirty &&
            !window.confirm(
                "You have unsaved changes. Are you sure you want to cancel?"
            )
        ) {
            return;
        }

        onCancel();
    };

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
            noValidate
        >
            {errors.root?.server?.message && (
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                    {errors.root.server.message}
                </div>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FormField
                    id="name"
                    label="Organization name"
                    required
                    error={errors.name?.message}
                >
                    <input
                        id="name"
                        {...register("name")}
                        className={inputClassName}
                        placeholder="e.g. Acme Technologies"
                        disabled={isSubmitting}
                    />
                </FormField>

                <FormField
                    id="slug"
                    label="Organization slug"
                    required
                    error={errors.slug?.message}
                >
                    <input
                        id="slug"
                        {...register("slug")}
                        className={inputClassName}
                        placeholder="e.g. acme-technologies"
                        disabled={isSubmitting}
                    />
                </FormField>

                <div className="sm:col-span-2">
                    <FormField
                        id="email"
                        label="Contact email"
                        required
                        error={errors.email?.message}
                    >
                        <input
                            id="email"
                            type="email"
                            {...register("email")}
                            className={inputClassName}
                            placeholder="contact@company.com"
                            disabled={isSubmitting}
                        />
                    </FormField>
                </div>

                <FormField
                    id="industry"
                    label="Industry"
                    required
                    error={errors.industry?.message}
                >
                    <input
                        id="industry"
                        {...register("industry")}
                        className={inputClassName}
                        placeholder="e.g. Technology"
                        disabled={isSubmitting}
                    />
                </FormField>

                <FormField
                    id="location"
                    label="Location"
                    required
                    error={errors.location?.message}
                >
                    <input
                        id="location"
                        {...register("location")}
                        className={inputClassName}
                        placeholder="e.g. Ahmedabad, India"
                        disabled={isSubmitting}
                    />
                </FormField>

                <FormField
                    id="status"
                    label="Organization status"
                    required
                    error={errors.status?.message}
                >
                    <select
                        id="status"
                        {...register("status")}
                        className={inputClassName}
                        disabled={isSubmitting}
                    >
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                    </select>
                </FormField>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isSubmitting}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {isSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isEditMode ? (
                        <Save className="h-4 w-4" />
                    ) : (
                        <Building2 className="h-4 w-4" />
                    )}

                    {isSubmitting
                        ? "Saving..."
                        : isEditMode
                            ? "Save changes"
                            : "Create organization"}
                </button>
            </div>
        </form>
    );
};

export default OrganizationForm;