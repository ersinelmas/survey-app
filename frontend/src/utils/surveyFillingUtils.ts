import type { SurveyFillQuestion } from '../types/surveyFilling';

export interface QuestionAnswer {
    optionIds: string[];
    text: string;
}

export const MAX_FREETEXT_LENGTH = 1000;

export function isQuestionAnswered(question: SurveyFillQuestion, answer: QuestionAnswer | undefined): boolean {
    if (!answer) return false;
    if (question.type === 'FreeText') return answer.text.trim().length > 0;
    return answer.optionIds.length > 0;
}
