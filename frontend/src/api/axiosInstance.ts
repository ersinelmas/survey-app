import axios, { type InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse } from '../types/auth';

const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5092/api',
    withCredentials: true,
    timeout: 15000,
});

const AUTH_ENDPOINTS = [
    '/Auth/login',
    '/Auth/register',
    '/Auth/refresh',
    '/Auth/logout',
    '/Auth/password',
    '/Auth/me',
];

let accessToken: string | null = null;
let refreshPromise: Promise<AuthResponse> | null = null;

type SessionListener = (auth: AuthResponse | null) => void;
const listeners = new Set<SessionListener>();

export function getAccessToken(): string | null {
    return accessToken;
}

export function setAccessToken(token: string | null): void {
    accessToken = token;
}

export function subscribeSessionChange(listener: SessionListener): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

function notifySessionChange(auth: AuthResponse | null): void {
    listeners.forEach((listener) => listener(auth));
}

export async function performRefresh(): Promise<AuthResponse> {
    refreshPromise ??= axios
        .post<AuthResponse>(
            `${axiosInstance.defaults.baseURL}/Auth/refresh`,
            {},
            { withCredentials: true, timeout: 15000 }
        )
        .then((response) => {
            accessToken = response.data.token;
            notifySessionChange(response.data);
            return response.data;
        })
        .finally(() => {
            refreshPromise = null;
        });

    return refreshPromise;
}

axiosInstance.interceptors.request.use((config) => {
    if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
    _retry?: boolean;
}

axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config as RetryableRequestConfig | undefined;
        const url = originalRequest?.url ?? '';

        const isAuthEndpoint = AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));
        const isPublicEndpoint = url.includes('/public/');

        if (
            error.response?.status === 401 &&
            originalRequest &&
            !isAuthEndpoint &&
            !isPublicEndpoint &&
            !originalRequest._retry &&
            accessToken !== null
        ) {
            originalRequest._retry = true;
            try {
                const refreshed = await performRefresh();
                originalRequest.headers.Authorization = `Bearer ${refreshed.token}`;
                return axiosInstance(originalRequest);
            } catch {
                accessToken = null;
                notifySessionChange(null);
                return Promise.reject(error);
            }
        }

        return Promise.reject(error);
    }
);

export default axiosInstance;
