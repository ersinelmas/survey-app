import axiosInstance from './axiosInstance';
import type { Survey, CreateSurveyRequest, UpdateSurveyRequest, SurveyReport } from '../types/survey';
import type { PagedResult } from '../types/common';

export const getSurveysPaged = async (page: number, pageSize: number, all = false): Promise<PagedResult<Survey>> => {
    const response = await axiosInstance.get<PagedResult<Survey>>('/Surveys', {
        params: all ? { page, pageSize, all: true } : { page, pageSize },
    });
    return response.data;
};

export const createSurvey = async (data: CreateSurveyRequest): Promise<Survey> => {
    const response = await axiosInstance.post<Survey>('/Surveys', data);
    return response.data;
};

export const updateSurvey = async (id: string, data: UpdateSurveyRequest): Promise<Survey> => {
    const response = await axiosInstance.put<Survey>(`/Surveys/${id}`, data);
    return response.data;
};

export const deleteSurvey = async (id: string): Promise<void> => {
    await axiosInstance.delete(`/Surveys/${id}`);
};

export const getSurveyReport = async (id: string): Promise<SurveyReport> => {
    const response = await axiosInstance.get<SurveyReport>(`/Surveys/${id}/report`);
    return response.data;
};
