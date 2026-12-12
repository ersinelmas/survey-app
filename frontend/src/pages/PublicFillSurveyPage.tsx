import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import { Box, Typography, Paper, Button, Alert, Container, Link } from '@mui/material';
import SurveyQuestionInput from '../components/SurveyQuestionInput';
import { isQuestionAnswered, type QuestionAnswer } from '../utils/surveyFillingUtils';
import { getPublicSurvey, submitPublicSurvey } from '../api/surveyFillingApi';
import type { PublicSurveyDetail, SurveyFillQuestion, SubmitAnswer } from '../types/surveyFilling';
import { extractErrorMessage } from '../api/errorHelper';
import { useAuth } from '../context/useAuth';

function toSubmitAnswer(questionId: string, question: SurveyFillQuestion, answer: QuestionAnswer): SubmitAnswer {
    if (question.type === 'FreeText') {
        return { questionId, selectedOptionIds: [], textValue: answer.text.trim() };
    }
    return { questionId, selectedOptionIds: answer.optionIds, textValue: null };
}

function getOrCreateRespondentToken(surveyId: string): string {
    const key = `public-survey-token-${surveyId}`;
    try {
        const existing = localStorage.getItem(key);
        if (existing) return existing;
        const newToken = crypto.randomUUID();
        localStorage.setItem(key, newToken);
        return newToken;
    } catch {
        return crypto.randomUUID();
    }
}

function PublicFillSurveyPage() {
    const { surveyId } = useParams<{ surveyId: string }>();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const [survey, setSurvey] = useState<PublicSurveyDetail | null>(null);
    const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>({});
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!surveyId) return;
        let active = true;

        getPublicSurvey(surveyId)
            .then((data) => {
                if (!active) return;
                setSurvey(data);
                setAnswers({});
                setSubmitted(false);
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
            await submitPublicSurvey(surveyId, {
                answers: survey.questions.map((q) => {
                    const ans = answers[q.questionId] ?? { optionIds: [], text: '' };
                    return toSubmitAnswer(q.questionId, q, ans);
                }),
                respondentToken: getOrCreateRespondentToken(surveyId),
            });
            setSubmitted(true);
        } catch (err) {
            setError(extractErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Container component="main" maxWidth="sm" sx={{ py: { xs: 3, sm: 5 } }}>
            {loading && <Typography>Yükleniyor...</Typography>}

            {!loading && !survey && (
                <Alert severity="error">{error || 'Anket bulunamadı.'}</Alert>
            )}

            {!loading && survey && survey.requireLogin && !isAuthenticated && (
                <Paper sx={{ p: 3 }}>
                    <Typography variant="h6" component="h1" sx={{ mb: 1 }}>{survey.title}</Typography>
                    <Alert severity="info" sx={{ mb: 2 }}>
                        Bu anketi yanıtlamak için giriş yapmanız gerekiyor.
                    </Alert>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                            variant="contained"
                            component={RouterLink}
                            to={`/login?redirect=/public/surveys/${surveyId}`}
                        >
                            Giriş Yap
                        </Button>
                        <Button
                            variant="outlined"
                            component={RouterLink}
                            to={`/register?redirect=/public/surveys/${surveyId}`}
                        >
                            Üye Ol
                        </Button>
                    </Box>
                </Paper>
            )}

            {!loading && survey && (!survey.requireLogin || isAuthenticated) && survey.hasAlreadyResponded && !submitted && (
                <Paper sx={{ p: 3, textAlign: 'center' }}>
                    <Typography variant="h6" component="h1" sx={{ mb: 1 }}>{survey.title}</Typography>
                    <Alert severity="info" sx={{ mb: 2, textAlign: 'left' }}>
                        Bu anketi daha önce yanıtladınız.
                    </Alert>
                    {isAuthenticated && (
                        <Button variant="outlined" onClick={() => navigate('/dashboard')}>
                            Panele Dön
                        </Button>
                    )}
                </Paper>
            )}

            {!loading && survey && (!survey.requireLogin || isAuthenticated) && !survey.hasAlreadyResponded && !submitted && (
                <>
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

                        <Button type="submit" variant="contained" disabled={submitting}>
                            {submitting ? 'Gönderiliyor...' : 'Anketi Gönder'}
                        </Button>
                    </form>
                </>
            )}

            {submitted && (
                <Paper sx={{ p: 3, textAlign: 'center' }}>
                    <Typography variant="h6" component="h1" sx={{ mb: 1 }}>Teşekkürler!</Typography>
                    <Typography color="text.secondary" sx={{ mb: isAuthenticated ? 2 : 0 }}>
                        Yanıtınız kaydedildi.
                    </Typography>
                    {isAuthenticated && (
                        <Link component="button" onClick={() => navigate('/dashboard')}>
                            Panele dön
                        </Link>
                    )}
                </Paper>
            )}
        </Container>
    );
}

export default PublicFillSurveyPage;
