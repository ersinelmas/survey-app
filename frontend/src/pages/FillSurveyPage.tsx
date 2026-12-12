import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Typography, Button, Alert } from '@mui/material';
import Layout from '../components/Layout';
import BackButton from '../components/BackButton';
import SurveyQuestionInput from '../components/SurveyQuestionInput';
import { isQuestionAnswered, type QuestionAnswer } from '../utils/surveyFillingUtils';
import { getSurveyToFill, submitSurvey } from '../api/surveyFillingApi';
import type { SurveyFillDetail, SurveyFillQuestion, SubmitAnswer } from '../types/surveyFilling';
import { extractErrorMessage } from '../api/errorHelper';

function toSubmitAnswer(questionId: string, question: SurveyFillQuestion, answer: QuestionAnswer): SubmitAnswer {
    if (question.type === 'FreeText') {
        return { questionId, selectedOptionIds: [], textValue: answer.text.trim() };
    }
    return { questionId, selectedOptionIds: answer.optionIds, textValue: null };
}

function FillSurveyPage() {
    const { surveyId } = useParams<{ surveyId: string }>();
    const navigate = useNavigate();
    const [survey, setSurvey] = useState<SurveyFillDetail | null>(null);
    const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>({});
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!surveyId) return;
        let active = true;

        getSurveyToFill(surveyId)
            .then((data) => {
                if (!active) return;
                setSurvey(data);
                setAnswers({});
                setError('');
            })
            .catch((err) => {
                if (!active) return;
                setSurvey(null);
                setError(extractErrorMessage(err));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [surveyId]);

    const handleSingleChoiceChange = (questionId: string, optionId: string) => {
        setAnswers((prev) => ({ ...prev, [questionId]: { optionIds: [optionId], text: '' } }));
    };

    const handleMultipleChoiceChange = (questionId: string, optionId: string, checked: boolean) => {
        setAnswers((prev) => {
            const current = prev[questionId]?.optionIds ?? [];
            const optionIds = checked ? [...current, optionId] : current.filter((id) => id !== optionId);
            return { ...prev, [questionId]: { optionIds, text: '' } };
        });
    };

    const handleTextChange = (questionId: string, text: string) => {
        setAnswers((prev) => ({ ...prev, [questionId]: { optionIds: [], text } }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!survey || !surveyId || submitting) return;

        if (!survey.questions.every((q) => isQuestionAnswered(q, answers[q.questionId]))) {
            setError('Lütfen tüm soruları cevaplayın.');
            return;
        }

        setSubmitting(true);
        setError('');
        try {
            await submitSurvey(surveyId, {
                answers: survey.questions.map((q) => {
                    const ans = answers[q.questionId] ?? { optionIds: [], text: '' };
                    return toSubmitAnswer(q.questionId, q, ans);
                }),
            });
            navigate('/my-surveys');
        } catch (err) {
            setError(extractErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <Layout>
                <BackButton label="Anketlerime Dön" onClick={() => navigate('/my-surveys')} />
                <Typography>Yükleniyor...</Typography>
            </Layout>
        );
    }

    if (!survey) {
        return (
            <Layout>
                <BackButton label="Anketlerime Dön" onClick={() => navigate('/my-surveys')} />
                <Alert severity="error">{error || 'Anket bulunamadı.'}</Alert>
            </Layout>
        );
    }

    return (
        <Layout>
            <BackButton label="Anketlerime Dön" onClick={() => navigate('/my-surveys')} />
            <Typography variant="h5" component="h1">{survey.title}</Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                {survey.description}
            </Typography>

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <form onSubmit={handleSubmit}>
                {survey.questions.map((question, index) => (
                    <SurveyQuestionInput
                        key={question.questionId}
                        question={question}
                        index={index}
                        answer={answers[question.questionId]}
                        onSingleChoiceChange={handleSingleChoiceChange}
                        onMultipleChoiceChange={handleMultipleChoiceChange}
                        onTextChange={handleTextChange}
                    />
                ))}

                <Box sx={{ mt: 2 }}>
                    <Button type="submit" variant="contained" disabled={submitting}>
                        {submitting ? 'Gönderiliyor...' : 'Anketi Gönder'}
                    </Button>
                </Box>
            </form>
        </Layout>
    );
}

export default FillSurveyPage;
