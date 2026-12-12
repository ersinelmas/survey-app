import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { login as loginApi, register as registerApi, logout as logoutApi } from '../api/authApi';
import { performRefresh, setAccessToken, subscribeSessionChange } from '../api/axiosInstance';
import type { AuthResponse, LoginRequest, RegisterRequest } from '../types/auth';
import { AuthContext, type AuthContextType } from './authContextDef';

const AUTH_CHANNEL_NAME = 'surveyapp_auth';

function parseJwtClaims(token: string): { email?: string; isAdmin?: boolean } {
    try {
        const parts = token.split('.');
        if (parts.length < 2) return {};
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
        const binary = atob(padded);
        const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
        const json = new TextDecoder().decode(bytes);
        const payload = JSON.parse(json) as Record<string, unknown>;

        const emailClaim =
            (payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] as string | undefined) ??
            (payload['email'] as string | undefined);
        const isAdminClaim = payload['IsAdmin'] === 'true' || payload['IsAdmin'] === true;

        return { email: emailClaim, isAdmin: isAdminClaim };
    } catch {
        return {};
    }
}

function clearLegacyStorage(): void {
    try {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('email');
        localStorage.removeItem('isAdmin');
    } catch {
        // Ignore storage access errors in restricted environments
    }
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState<string | null>(null);
    const [email, setEmail] = useState<string | null>(null);
    const [isAdmin, setIsAdmin] = useState<boolean>(false);
    const [initializing, setInitializing] = useState<boolean>(true);

    const applySession = useCallback((auth: AuthResponse | null) => {
        if (!auth) {
            setAccessToken(null);
            setToken(null);
            setEmail(null);
            setIsAdmin(false);
            return;
        }

        const claims = parseJwtClaims(auth.token);
        setAccessToken(auth.token);
        setToken(auth.token);
        setEmail(claims.email ?? auth.email);
        setIsAdmin(claims.isAdmin ?? auth.isAdmin);
    }, []);

    const broadcastEvent = useCallback((type: 'login' | 'logout') => {
        try {
            if (typeof BroadcastChannel !== 'undefined') {
                const channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
                channel.postMessage({ type });
                channel.close();
            }
        } catch {
            // BroadcastChannel unavailable
        }
    }, []);

    useEffect(() => {
        clearLegacyStorage();

        let active = true;
        performRefresh()
            .then((auth) => {
                if (active) applySession(auth);
            })
            .catch(() => {
                if (active) applySession(null);
            })
            .finally(() => {
                if (active) setInitializing(false);
            });

        const unsubscribe = subscribeSessionChange((auth) => {
            applySession(auth);
        });

        let channel: BroadcastChannel | null = null;
        if (typeof BroadcastChannel !== 'undefined') {
            channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
            channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
                if (event.data?.type === 'logout') {
                    applySession(null);
                } else if (event.data?.type === 'login') {
                    performRefresh()
                        .then(applySession)
                        .catch(() => applySession(null));
                }
            };
        }

        return () => {
            active = false;
            unsubscribe();
            channel?.close();
        };
    }, [applySession]);

    const updateAuthSession = useCallback(
        (data: AuthResponse) => {
            applySession(data);
            broadcastEvent('login');
        },
        [applySession, broadcastEvent]
    );

    const login = useCallback(
        async (data: LoginRequest) => {
            const response = await loginApi(data);
            applySession(response);
            broadcastEvent('login');
        },
        [applySession, broadcastEvent]
    );

    const register = useCallback(
        async (data: RegisterRequest) => {
            const response = await registerApi(data);
            applySession(response);
            broadcastEvent('login');
        },
        [applySession, broadcastEvent]
    );

    const logout = useCallback(() => {
        logoutApi().catch(() => {
            // Sunucuya ulaşılamasa bile kullanıcı için yerel oturum sonlandırılır.
        });
        applySession(null);
        broadcastEvent('logout');
    }, [applySession, broadcastEvent]);

    const value = useMemo<AuthContextType>(
        () => ({
            token,
            email,
            isAdmin,
            isAuthenticated: !!token,
            initializing,
            login,
            register,
            logout,
            updateAuthSession,
        }),
        [token, email, isAdmin, initializing, login, register, logout, updateAuthSession]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
