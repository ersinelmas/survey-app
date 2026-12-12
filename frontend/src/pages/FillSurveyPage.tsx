import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Chip } from '@mui/material';
import { Send } from '@mui/icons-material';
import Layout from '../components/Layout';
import PageHeader from '../components/PageHeader';
import SurveyProgressBar from '../components/SurveyProgressBar';
import SurveyQuestionInput from '../components/SurveyQuestionInput';
import { SurveyFormSkeleton } from '../components/LoadingSkeletons';
import { isQuestionAnswered, type QuestionAnswer } from '../utils/surveyFillingUtils';
import { getSurveyToFill, submitSurvey } from '../api/surveyFillingApi';
import type { SurveyFillDetail, SurveyFillQuestion, SubmitAnswer } from '../types/surveyFilling';
import { extractErrorMessage } from '../api/errorHelper';
import { useSnackbar } from '../context/useSnackbar';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function toSubmitAnswer(questionId: string, question: SurveyFillQuestion, answer: QuestionAnswer): SubmitAnswer {
    if (question.type === 'FreeText') {
        return { questionId, selectedOptionIds: [], textValue: answer.text.trim() };
    }
    return { questionId, selectedOptionIds: answer.optionIds, textValue: null };
}

function FillSurveyPage() {
    const { surveyId } = useParams<{ surveyId: string }>();
    const navigate = useNavigate();
    const { showSuccess } = useSnackbar();
    const [survey, setSurvey] = useState<SurveyFillDetail | null>(null);
    const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>({});
    const [error, setError] = useState('');
    const [attemptedSubmit, setAttemptedSubmit] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [loading, setLoading] = useState(true);

    useDocumentTitle(survey?.title ?? 'Anket Doldur');

    useEffect(() => {
        if (!surveyId) return;
        let active = true;

        getSurveyToFill(surveyId)
            .then((data) => {
                if (!active) return;
                setSurvey(data);
                setAnswers({});
                setAttemptedSubmit(false);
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

    const handleClearAnswer = (questionId: string) => {
        setAnswers((prev) => {
            const next = { ...prev };
            delete next[questionId];
            return next;
        });
    };

    const answeredCount = survey
        ? survey.questions.filter((q) => isQuestionAnswered(q, answers[q.questionId])).length
        : 0;
    const requiredQuestions = survey ? survey.questions.filter((q) => q.isRequired) : [];
    const requiredAnsweredCount = requiredQuestions.filter((q) => isQuestionAnswered(q, answers[q.questionId])).length;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!survey || !surveyId || submitting) return;

        const missingRequired = survey.questions.filter((q) => q.isRequired && !isQuestionAnswered(q, answers[q.questionId]));
        if (missingRequired.length > 0) {
            setAttemptedSubmit(true);
            setError(`Lütfen eksik ${missingRequired.length} zorunlu soruyu cevaplayın.`);
            const firstMissingEl = document.getElementById(`question-card-${missingRequired[0].questionId}`);
            firstMissingEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        const answeredQuestions = survey.questions.filter((q) => isQuestionAnswered(q, answers[q.questionId]));
        if (answeredQuestions.length === 0) {
            setError('Lütfen en az bir soruyu cevaplayın.');
            return;
        }

        setSubmitting(true);
        setError('');
        try {
            await submitSurvey(surveyId, {
                answers: answeredQuestions.map((q) => toSubmitAnswer(q.questionId, q, answers[q.questionId])),
            });
            showSuccess('Anket yanıtınız kaydedildi.');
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
                <SurveyFormSkeleton />
            </Layout>
        );
    }

    if (!survey) {
        return (
            <Layout>
                <Box sx={{ maxWidth: 740, mx: 'auto' }}>
                    <PageHeader title="Anket Bulunamadı" backLabel="Anketlerime Dön" onBack={() => navigate('/my-surveys')} />
                    <Alert severity="error">{error || 'Anket bulunamadı.'}</Alert>
                </Box>
            </Layout>
        );
    }

    return (
        <Layout>
            <Box sx={{ maxWidth: 740, mx: 'auto' }}>
                <PageHeader
                    title={survey.title}
                    subtitle={survey.description}
                    badge={<Chip label={`${survey.questions.length} soru`} size="small" />}
                    backLabel="Anketlerime Dön"
                    onBack={() => navigate('/my-surveys')}
                />

                <SurveyProgressBar
                    answeredCount={answeredCount}
                    totalCount={survey.questions.length}
                    requiredAnsweredCount={requiredAnsweredCount}
                    requiredTotalCount={requiredQuestions.length}
                />

                {error && <Alert severity="error" sx={{ mb: 2.5 }}>{error}</Alert>}

                <form onSubmit={handleSubmit}>
                    {survey.questions.map((question, index) => (
                        <SurveyQuestionInput
                            key={question.questionId}
                            question={question}
                            index={index}
                            totalQuestions={survey.questions.length}
                            missing={attemptedSubmit && question.isRequired && !isQuestionAnswered(question, answers[question.questionId])}
                            answer={answers[question.questionId]}
                            onSingleChoiceChange={handleSingleChoiceChange}
                            onMultipleChoiceChange={handleMultipleChoiceChange}
                            onTextChange={handleTextChange}
                            onClearAnswer={handleClearAnswer}
                        />
                    ))}

                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
                        <Button type="submit" variant="contained" size="large" endIcon={<Send />} disabled={submitting}>
                            {submitting ? 'Gönderiliyor...' : 'Anketi Gönder'}
                        </Button>
                    </Box>
                </form>
            </Box>
        </Layout>
    );
}

export default FillSurveyPage;
