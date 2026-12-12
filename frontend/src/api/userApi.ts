import axiosInstance from './axiosInstance';
import type { UserSearchResult } from '../types/user';

export const searchUsers = async (query: string, signal?: AbortSignal): Promise<UserSearchResult[]> => {
    const response = await axiosInstance.get<UserSearchResult[]>('/Users/search', {
        params: { query },
        signal,
    });
    return response.data;
};
