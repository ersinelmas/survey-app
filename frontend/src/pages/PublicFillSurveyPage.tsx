import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import {
    alpha, Box, Button, Chip, Container, IconButton, Link, Paper, Tooltip, Typography, useTheme,
} from '@mui/material';
import {
    CheckCircleOutlined, DarkModeOutlined, InfoOutlined, LightModeOutlined, LockOutlined, Send,
} from '@mui/icons-material';
import { Alert } from '@mui/material';
import BrandLogo from '../components/BrandLogo';
import SurveyProgressBar from '../components/SurveyProgressBar';
import SurveyQuestionInput from '../components/SurveyQuestionInput';
import { SurveyFormSkeleton } from '../components/LoadingSkeletons';
import { isQuestionAnswered, type QuestionAnswer } from '../utils/surveyFillingUtils';
import { getPublicSurvey, submitPublicSurvey } from '../api/surveyFillingApi';
import type { PublicSurveyDetail, SurveyFillQuestion, SubmitAnswer } from '../types/surveyFilling';
import { extractErrorMessage } from '../api/errorHelper';
import { useAuth } from '../context/useAuth';
import { useThemeMode } from '../context/useThemeMode';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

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
    const theme = useTheme();
    const { mode, toggleMode } = useThemeMode();
    const { surveyId } = useParams<{ surveyId: string }>();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const [survey, setSurvey] = useState<PublicSurveyDetail | null>(null);
    const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>({});
    const [error, setError] = useState('');
    const [attemptedSubmit, setAttemptedSubmit] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(true);

    useDocumentTitle(survey?.title ?? 'Anket');

    useEffect(() => {
        if (!surveyId) return;
        let active = true;

        getPublicSurvey(surveyId)
            .then((data) => {
                if (!active) return;
                setSurvey(data);
                setAnswers({});
                setAttemptedSubmit(false);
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
            await submitPublicSurvey(surveyId, {
                answers: answeredQuestions.map((q) => toSubmitAnswer(q.questionId, q, answers[q.questionId])),
                respondentToken: getOrCreateRespondentToken(surveyId),
            });
            setSubmitted(true);
        } catch (err) {
            setError(extractErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    const themeLabel = mode === 'dark' ? 'Aydınlık moda geç' : 'Karanlık moda geç';
    const reportAbuseHref = `mailto:contact@ersinelmas.com?subject=${encodeURIComponent(
        `Anket İhlal Bildirimi (${surveyId ?? ''})`
    )}&body=${encodeURIComponent(
        `Bildirilen anket bağlantısı: ${typeof window !== 'undefined' ? window.location.href : ''}\n\nİhlal nedeni / açıklama:\n`
    )}`;

    return (
        <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
            <Box
                component="header"
                sx={{
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    bgcolor: 'background.paper',
                    py: 1.5,
                }}
            >
                <Container
                    maxWidth="md"
                    sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}
                >
                    <Button
                        component={RouterLink}
                        to={isAuthenticated ? '/dashboard' : '/login'}
                        color="inherit"
                        sx={{ px: 0.5 }}
                    >
                        <BrandLogo size="sm" />
                    </Button>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {isAuthenticated && (
                            <Button size="small" variant="outlined" onClick={() => navigate('/dashboard')}>
                                Panel
                            </Button>
                        )}
                        <Tooltip title={themeLabel}>
                            <IconButton
                                size="small"
                                onClick={toggleMode}
                                aria-label={themeLabel}
                                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}
                            >
                                {mode === 'dark' ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
                            </IconButton>
                        </Tooltip>
                    </Box>
                </Container>
            </Box>

            <Container component="main" maxWidth="md" sx={{ py: { xs: 3, sm: 5 }, flexGrow: 1 }}>
                <Box sx={{ maxWidth: 740, mx: 'auto' }}>
                    {loading && <SurveyFormSkeleton />}

                    {!loading && !survey && (
                        <Paper sx={{ p: 4, textAlign: 'center' }}>
                            <Alert severity="error" sx={{ textAlign: 'left' }}>
                                {error || 'Anket bulunamadı.'}
                            </Alert>
                        </Paper>
                    )}

                    {!loading && survey && survey.requireLogin && !isAuthenticated && (
                        <Paper sx={{ p: { xs: 3, sm: 4 }, textAlign: 'center' }}>
                            <Box
                                sx={{
                                    width: 52,
                                    height: 52,
                                    borderRadius: '50%',
                                    bgcolor: alpha(theme.palette.primary.main, 0.1),
                                    color: 'primary.main',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    mb: 2,
                                }}
                            >
                                <LockOutlined />
                            </Box>
                            <Typography variant="h5" component="h1" sx={{ mb: 1 }}>
                                {survey.title}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                                Bu anketi yanıtlamak için hesabınıza giriş yapmanız veya üye olmanız gerekiyor.
                            </Typography>
                            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, flexWrap: 'wrap' }}>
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
                        <Paper sx={{ p: { xs: 3, sm: 4 }, textAlign: 'center' }}>
                            <Box
                                sx={{
                                    width: 52,
                                    height: 52,
                                    borderRadius: '50%',
                                    bgcolor: alpha(theme.palette.info.main, 0.12),
                                    color: 'info.main',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    mb: 2,
                                }}
                            >
                                <InfoOutlined />
                            </Box>
                            <Typography variant="h5" component="h1" sx={{ mb: 1 }}>
                                {survey.title}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: isAuthenticated ? 3 : 0 }}>
                                Bu anketi daha önce yanıtladınız. Katılımınız için teşekkür ederiz.
                            </Typography>
                            {isAuthenticated && (
                                <Button variant="outlined" onClick={() => navigate('/dashboard')}>
                                    Panele Dön
                                </Button>
                            )}
                        </Paper>
                    )}

                    {!loading && survey && (!survey.requireLogin || isAuthenticated) && !survey.hasAlreadyResponded && !submitted && (
                        <>
                            <Box sx={{ mb: 3 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 1 }}>
                                    <Typography variant="h5" component="h1">
                                        {survey.title}
                                    </Typography>
                                    <Chip label={`${survey.questions.length} soru`} size="small" />
                                </Box>
                                {survey.description && (
                                    <Typography variant="body1" color="text.secondary">
                                        {survey.description}
                                    </Typography>
                                )}
                            </Box>

                            <SurveyProgressBar
                                answeredCount={answeredCount}
                                totalCount={survey.questions.length}
                                requiredAnsweredCount={requiredAnsweredCount}
                                requiredTotalCount={requiredQuestions.length}
                                stickyTop={16}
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

                            <Paper variant="outlined" sx={{ p: 2, mt: 3, borderRadius: 2 }}>
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.6 }}>
                                    Bu anket Survey App tarafından değil, bir platform kullanıcısı tarafından oluşturulmuştur.
                                    Şifre, kart bilgisi veya hassas kişisel verilerinizi paylaşmayın.{' '}
                                    <Link href={reportAbuseHref} color="secondary" sx={{ fontWeight: 600 }}>
                                        Kötüye Kullanım Bildir
                                    </Link>
                                </Typography>
                            </Paper>
                        </>
                    )}

                    {submitted && (
                        <Paper sx={{ p: { xs: 3, sm: 4 }, textAlign: 'center' }}>
                            <Box
                                sx={{
                                    width: 56,
                                    height: 56,
                                    borderRadius: '50%',
                                    bgcolor: alpha(theme.palette.secondary.main, 0.14),
                                    color: 'secondary.main',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    mb: 2,
                                }}
                            >
                                <CheckCircleOutlined sx={{ fontSize: 30 }} />
                            </Box>
                            <Typography variant="h5" component="h1" sx={{ mb: 1 }}>
                                Teşekkürler!
                            </Typography>
                            <Typography color="text.secondary" sx={{ mb: isAuthenticated ? 3 : 0 }}>
                                Yanıtınız başarıyla kaydedildi.
                            </Typography>
                            {isAuthenticated && (
                                <Button variant="contained" onClick={() => navigate('/dashboard')}>
                                    Panele Dön
                                </Button>
                            )}
                        </Paper>
                    )}
                </Box>
            </Container>

            <Box
                component="footer"
                sx={{
                    borderTop: '1px solid',
                    borderColor: 'divider',
                    py: 2,
                    px: 2,
                    display: 'flex',
                    justifyContent: 'center',
                    gap: 1.5,
                    flexWrap: 'wrap',
                }}
            >
                <Link component={RouterLink} to="/terms" variant="caption" color="text.secondary" underline="hover">
                    Kullanım Koşulları
                </Link>
                <Typography variant="caption" color="text.secondary">
                    ·
                </Typography>
                <Link component={RouterLink} to="/privacy" variant="caption" color="text.secondary" underline="hover">
                    Gizlilik Politikası
                </Link>
                <Typography variant="caption" color="text.secondary">
                    ·
                </Typography>
                <Link href={reportAbuseHref} variant="caption" color="text.secondary" underline="hover">
                    Kötüye Kullanım Bildir
                </Link>
            </Box>
        </Box>
    );
}

export default PublicFillSurveyPage;
