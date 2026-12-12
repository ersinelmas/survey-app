import { createContext } from 'react';
import type { AuthResponse, LoginRequest, RegisterRequest } from '../types/auth';

export interface AuthContextType {
    token: string | null;
    email: string | null;
    isAdmin: boolean;
    isAuthenticated: boolean;
    initializing: boolean;
    login: (data: LoginRequest) => Promise<void>;
    register: (data: RegisterRequest) => Promise<void>;
    logout: () => void;
    updateAuthSession: (data: AuthResponse) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
