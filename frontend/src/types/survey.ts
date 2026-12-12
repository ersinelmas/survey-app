export interface SurveyQuestionItem {
    questionId: string;
    questionText: string;
    order: number;
    isRequired: boolean;
}

export interface SurveyQuestionInput {
    questionId: string;
    isRequired: boolean;
}

export interface SurveyAssignedUser {
    userId: string;
    email: string;
    isCompleted: boolean;
}

export interface Survey {
    id: string;
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    isActive: boolean;
    isPublic: boolean;
    requireLoginForPublicResponses: boolean;
    ownerEmail?: string | null;
    questions: SurveyQuestionItem[];
    assignedUsers: SurveyAssignedUser[];
}

export interface CreateSurveyRequest {
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    isActive: boolean;
    isPublic: boolean;
    requireLoginForPublicResponses: boolean;
    questionIds: string[];
    questions: SurveyQuestionInput[];
    assignedUserIds: string[];
}

export type UpdateSurveyRequest = CreateSurveyRequest;

export interface UserCompletion {
    userId: string;
    email: string;
    completedAt: string | null;
}

export interface QuestionResponseSummary {
    questionId: string;
    questionText: string;
    isRemovedFromSurvey: boolean;
    userAnswers: { userEmail: string; answerText: string }[];
}

export interface SurveyReport {
    surveyId: string;
    title: string;
    totalAssigned: number;
    totalCompleted: number;
    totalRespondents: number;
    completedByUsers: UserCompletion[];
    pendingUsers: UserCompletion[];
    questionSummaries: QuestionResponseSummary[];
}