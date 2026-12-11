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

// Development-only mock API configuration.
const getMockNumber = (
    rawValue: string | undefined,
    fallback: number
): number => {
    const value = Number(rawValue);

    return rawValue !== undefined &&
        Number.isFinite(value) &&
        value >= 0
        ? value
        : fallback;
};

const randomBetween = (
    min: number,
    max: number
): number => {
    return Math.floor(
        Math.random() * (max - min + 1)
    ) + min;
};

const waitWithAbort = (
    duration: number,
    signal?: AxiosRequestConfig["signal"]
): Promise<void> => {
    return new Promise((resolve, reject) => {
        if (signal?.aborted) {
            reject(
                new ApiError(
                    "Request was cancelled.",
                    0,
                    "REQUEST_CANCELLED"
                )
            );
            return;
        }

        const onAbort = () => {
            clearTimeout(timer);

            reject(
                new ApiError(
                    "Request was cancelled.",
                    0,
                    "REQUEST_CANCELLED"
                )
            );
        };

        const timer = setTimeout(() => {
            signal?.removeEventListener?.("abort", onAbort);
            resolve();
        }, duration);

        signal?.addEventListener?.("abort", onAbort, {
            once: true,
        });
    });
};

const mockErrorScenarios = [
    {
        status: 401,
        code: "MOCK_UNAUTHORIZED",
        message: "Your session has expired. Please sign in again.",
    },
    {
        status: 403,
        code: "MOCK_FORBIDDEN",
        message: "You do not have permission to perform this action.",
    },
    {
        status: 409,
        code: "MOCK_CONFLICT",
        message: "The record changed before this request completed.",
    },
    {
        status: 429,
        code: "MOCK_RATE_LIMITED",
        message: "Too many requests. Please wait and try again.",
    },
    {
        status: 500,
        code: "MOCK_SERVER_ERROR",
        message: "The mock API encountered a server error.",
    },
] as const;

// Simulate network conditions in development only.
apiClient.interceptors.request.use(async (config) => {
    if (
        typeof window === "undefined" ||
        process.env.NODE_ENV !== "development"
    ) {
        return config;
    }

    const minDelay = getMockNumber(
        process.env.NEXT_PUBLIC_MOCK_API_DELAY_MIN_MS,
        0
    );

    const maxDelay = Math.max(
        minDelay,
        getMockNumber(
            process.env.NEXT_PUBLIC_MOCK_API_DELAY_MAX_MS,
            0
        )
    );

    if (maxDelay > 0) {
        await waitWithAbort(
            randomBetween(minDelay, maxDelay),
            config.signal
        );
    }

    if (
        process.env.NEXT_PUBLIC_MOCK_API_OFFLINE === "true" ||
        !navigator.onLine
    ) {
        throw new ApiError(
            "You appear to be offline. Check your connection and try again.",
            0,
            "NETWORK_OFFLINE"
        );
    }

    const timeoutRate = Math.min(
        1,
        getMockNumber(
            process.env.NEXT_PUBLIC_MOCK_API_TIMEOUT_RATE,
            0
        )
    );

    if (Math.random() < timeoutRate) {
        throw new ApiError(
            "The request timed out. Please try again.",
            0,
            "NETWORK_TIMEOUT"
        );
    }

    const errorRate = Math.min(
        1,
        getMockNumber(
            process.env.NEXT_PUBLIC_MOCK_API_ERROR_RATE,
            0
        )
    );

    if (Math.random() < errorRate) {
        const scenario =
            mockErrorScenarios[
            randomBetween(
                0,
                mockErrorScenarios.length - 1
            )
            ];

        if (scenario.status === 401) {
            window.dispatchEvent(
                new CustomEvent("app:session-expired")
            );
        }

        throw new ApiError(
            scenario.message,
            scenario.status,
            scenario.code
        );
    }

    return config;
});

// Centralized response error handling.
apiClient.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ApiFailure>) => {
        const status = error.response?.status ?? 0;
        const apiError = error.response?.data?.error;

        if (
            status === 401 &&
            typeof window !== "undefined"
        ) {
            window.dispatchEvent(
                new CustomEvent("app:session-expired")
            );
        }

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
