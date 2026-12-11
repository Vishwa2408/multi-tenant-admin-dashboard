import axios, {
    AxiosError,
    type AxiosRequestConfig,
} from "axios";

import type { ApiFailure, ApiResponse } from "@/types/api";

export class ApiError extends Error {
    status: number;
    code: string;
    details?: unknown;

    constructor(
        message: string,
        status: number,
        code: string,
        details?: unknown
    ) {
        super(message);

        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

export const apiClient = axios.create({
    baseURL: "/api",
    withCredentials: true,
    timeout: 15000,
    headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
    },
});

// Centralized response error handling.
apiClient.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ApiFailure>) => {
        const status = error.response?.status ?? 0;
        const apiError = error.response?.data?.error;

        return Promise.reject(
            new ApiError(
                apiError?.message ??
                error.message ??
                "Something went wrong. Please try again.",
                status,
                apiError?.code ?? "UNKNOWN_ERROR",
                apiError?.details
            )
        );
    }
);

// Reusable typed GET/POST/PUT/PATCH/DELETE requests.


export const apiRequest = async <T>(
    url: string,
    config: AxiosRequestConfig = {}
): Promise<T> => {
    const response = await apiClient.request<ApiResponse<T>>({
        url,
        ...config,
    });

    const payload = response.data;

    if (payload.success === false) {
        throw new ApiError(
            payload.error.message,
            response.status,
            payload.error.code,
            payload.error.details
        );
    }

    return payload.data;
};