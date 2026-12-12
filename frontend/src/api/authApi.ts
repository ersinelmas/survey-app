import axiosInstance from './axiosInstance';
import type {
    LoginRequest, RegisterRequest, AuthResponse, ChangePasswordRequest, DeleteAccountRequest, DataExport,
} from '../types/auth';

export const login = async (data: LoginRequest): Promise<AuthResponse> => {
    const response = await axiosInstance.post<AuthResponse>('/Auth/login', data);
    return response.data;
};

export const register = async (data: RegisterRequest): Promise<AuthResponse> => {
    const response = await axiosInstance.post<AuthResponse>('/Auth/register', data);
    return response.data;
};

export const refresh = async (): Promise<AuthResponse> => {
    const response = await axiosInstance.post<AuthResponse>('/Auth/refresh', {});
    return response.data;
};

export const logout = async (): Promise<void> => {
    await axiosInstance.post('/Auth/logout', {});
};

export const changePassword = async (data: ChangePasswordRequest): Promise<AuthResponse> => {
    const response = await axiosInstance.put<AuthResponse>('/Auth/password', data);
    return response.data;
};

export const deleteAccount = async (data: DeleteAccountRequest): Promise<void> => {
    await axiosInstance.delete('/Auth/me', { data });
};

export const getDataExport = async (): Promise<DataExport> => {
    const response = await axiosInstance.get<DataExport>('/Auth/me/data-export');
    return response.data;
};
