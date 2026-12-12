import { useEffect, useState } from 'react';
import {
    alpha, Box, Button, Card, CardActionArea, CardActions, CardContent, Chip, Grid,
    Skeleton, Typography, useTheme,
} from '@mui/material';
import {
    Add, ArrowForward, AssignmentOutlined, EventAvailableOutlined, HelpOutlineOutlined, ListAltOutlined,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/PageHeader';
import { getMyActiveSurveys } from '../api/surveyFillingApi';
import { getSurveysPaged } from '../api/surveyApi';
import { getQuestionsPaged } from '../api/questionApi';
import { getAnswerTemplatesPaged } from '../api/answerTemplateApi';
import type { AssignedSurvey } from '../types/surveyFilling';
import { useAuth } from '../context/useAuth';
import { fontFamilyMono } from '../theme';
import { daysUntilUtc, formatDate } from '../utils/date';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const workflowSections = [
    {
        step: '01',
        title: 'Cevap Şablonları',
        description: 'Anketlerde kullanılacak şık kalıplarını (Evet/Hayır, 1-5 puan vb.) tanımlayın.',
        icon: <ListAltOutlined sx={{ fontSize: 28 }} />,
        path: '/answer-templates',
    },
    {
        step: '02',
        title: 'Sorular',
        description: 'Cevap şablonlarına bağlı soruları veya açık uçlu soruları yönetin.',
        icon: <HelpOutlineOutlined sx={{ fontSize: 28 }} />,
        path: '/questions',
    },
    {
        step: '03',
        title: 'Anketler',
        description: 'Soruları sıralayıp anket yayınlayın, herkese açık link veya rapor alın.',
        icon: <AssignmentOutlined sx={{ fontSize: 28 }} />,
        path: '/surveys',
    },
    {
        step: '04',
        title: 'Doldurmam Gerekenler',
        description: 'Size atanan ve süresi devam eden anketleri görüntüleyip yanıtlayın.',
        icon: <EventAvailableOutlined sx={{ fontSize: 28 }} />,
        path: '/my-surveys',
    },
];

interface DashboardStats {
    pendingSurveys: AssignedSurvey[];
    surveysTotal: number | null;
    questionsTotal: number | null;
    templatesTotal: number | null;
}

function Dashboard() {
    useDocumentTitle('Panel');
    const theme = useTheme();
    const navigate = useNavigate();
    const { email } = useAuth();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<DashboardStats>({
        pendingSurveys: [],
        surveysTotal: null,
        questionsTotal: null,
        templatesTotal: null,
    });

    useEffect(() => {
        let active = true;

        Promise.allSettled([
            getMyActiveSurveys(),
            getSurveysPaged(1, 1),
            getQuestionsPaged(1, 1),
            getAnswerTemplatesPaged(1, 1),
        ])
            .then(([pendingRes, surveysRes, questionsRes, templatesRes]) => {
                if (!active) return;
                const sortedPending =
                    pendingRes.status === 'fulfilled'
                        ? [...pendingRes.value].sort((a, b) => a.endDate.localeCompare(b.endDate))
                        : [];
                setStats({
                    pendingSurveys: sortedPending,
                    surveysTotal: surveysRes.status === 'fulfilled' ? surveysRes.value.totalCount : null,
                    questionsTotal: questionsRes.status === 'fulfilled' ? questionsRes.value.totalCount : null,
                    templatesTotal: templatesRes.status === 'fulfilled' ? templatesRes.value.totalCount : null,
                });
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    const displayName = email ? email.split('@')[0] : '';
    const statCards = [
        {
            label: 'Doldurulacak Anket',
            value: stats.pendingSurveys.length,
            path: '/my-surveys',
            accent: stats.pendingSurveys.length > 0,
            icon: <EventAvailableOutlined fontSize="small" />,
        },
        {
            label: 'Anketler',
            value: stats.surveysTotal ?? '—',
            path: '/surveys',
            accent: false,
            icon: <AssignmentOutlined fontSize="small" />,
        },
        {
            label: 'Sorular',
            value: stats.questionsTotal ?? '—',
            path: '/questions',
            accent: false,
            icon: <HelpOutlineOutlined fontSize="small" />,
        },
        {
            label: 'Cevap Şablonları',
            value: stats.templatesTotal ?? '—',
            path: '/answer-templates',
            accent: false,
            icon: <ListAltOutlined fontSize="small" />,
        },
    ];

    const previewPending = stats.pendingSurveys.slice(0, 3);

    return (
        <Layout>
            <PageHeader
                title={displayName ? `Hoş geldiniz, ${displayName}` : 'Panel'}
                subtitle="Kendi anketlerinizi oluşturun, sonuçları takip edin ve size atanan anketleri yanıtlayın."
                action={
                    <Button
                        variant="contained"
                        color="secondary"
                        startIcon={<Add />}
                        onClick={() => navigate('/surveys', { state: { openCreate: true } })}
                    >
                        Yeni Anket
                    </Button>
                }
            />

            <Grid container spacing={2} sx={{ mb: 4 }}>
                {statCards.map((item) => (
                    <Grid size={{ xs: 6, md: 3 }} key={item.path}>
                        <Card
                            sx={{
                                height: '100%',
                                borderColor: item.accent ? 'secondary.main' : 'divider',
                                '&:hover': { borderColor: 'secondary.main' },
                            }}
                        >
                            <CardActionArea onClick={() => navigate(item.path)} sx={{ height: '100%' }}>
                                <CardContent>
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                                            {item.label}
                                        </Typography>
                                        <Box
                                            sx={{
                                                color: item.accent ? 'secondary.main' : 'text.secondary',
                                                display: 'flex',
                                            }}
                                        >
                                            {item.icon}
                                        </Box>
                                    </Box>
                                    {loading ? (
                                        <Skeleton variant="text" width={52} height={42} />
                                    ) : (
                                        <Typography
                                            sx={{
                                                fontFamily: fontFamilyMono,
                                                fontSize: '2rem',
                                                fontWeight: 600,
                                                lineHeight: 1.1,
                                                color: item.accent ? 'secondary.main' : 'text.primary',
                                            }}
                                        >
                                            {item.value}
                                        </Typography>
                                    )}
                                </CardContent>
                            </CardActionArea>
                        </Card>
                    </Grid>
                ))}
            </Grid>

            {!loading && previewPending.length > 0 && (
                <Box sx={{ mb: 4 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, gap: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="h6" component="h2">
                                Bekleyen Anketleriniz
                            </Typography>
                            <Chip label={stats.pendingSurveys.length} size="small" color="secondary" />
                        </Box>
                        {stats.pendingSurveys.length > 3 && (
                            <Button size="small" endIcon={<ArrowForward fontSize="small" />} onClick={() => navigate('/my-surveys')}>
                                Tümünü Gör
                            </Button>
                        )}
                    </Box>

                    <Grid container spacing={2}>
                        {previewPending.map((survey) => {
                            const remaining = daysUntilUtc(survey.endDate);
                            const urgent = remaining <= 3;
                            const countdownText =
                                remaining < 0
                                    ? 'Süre doldu'
                                    : remaining === 0
                                        ? 'Bugün son gün'
                                        : `${remaining} gün kaldı`;
                            return (
                                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={survey.surveyId}>
                                    <Card sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                                        <Box sx={{ height: 3, bgcolor: urgent ? 'warning.main' : 'secondary.main' }} />
                                        <CardContent sx={{ flexGrow: 1 }}>
                                            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                                                {survey.title}
                                            </Typography>
                                            {survey.description && (
                                                <Typography
                                                    variant="body2"
                                                    color="text.secondary"
                                                    sx={{
                                                        mb: 2,
                                                        display: '-webkit-box',
                                                        WebkitLineClamp: 2,
                                                        WebkitBoxOrient: 'vertical',
                                                        overflow: 'hidden',
                                                    }}
                                                >
                                                    {survey.description}
                                                </Typography>
                                            )}
                                            <Chip
                                                icon={<EventAvailableOutlined sx={{ fontSize: 15 }} />}
                                                size="small"
                                                variant="outlined"
                                                color={urgent ? 'warning' : 'default'}
                                                label={
                                                    <span style={{ fontFamily: fontFamilyMono, fontSize: '0.75rem' }}>
                                                        {formatDate(survey.endDate)} · {countdownText}
                                                    </span>
                                                }
                                            />
                                        </CardContent>
                                        <CardActions sx={{ px: 2, pb: 2, pt: 0 }}>
                                            <Button
                                                size="small"
                                                variant="contained"
                                                endIcon={<ArrowForward fontSize="small" />}
                                                onClick={() => navigate(`/my-surveys/${survey.surveyId}`)}
                                            >
                                                Anketi Doldur
                                            </Button>
                                        </CardActions>
                                    </Card>
                                </Grid>
                            );
                        })}
                    </Grid>
                </Box>
            )}

            <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
                Anket İş Akışı
            </Typography>
            <Grid container spacing={2}>
                {workflowSections.map((section) => (
                    <Grid size={{ xs: 12, sm: 6, md: 3 }} key={section.path} sx={{ display: 'flex' }}>
                        <Card
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                width: '100%',
                                '&:hover': {
                                    borderColor: 'secondary.main',
                                    '& .workflow-arrow': { transform: 'translateX(3px)', color: 'secondary.main' },
                                },
                            }}
                        >
                            <CardActionArea
                                onClick={() => navigate(section.path)}
                                sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
                            >
                                <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                                        <Box
                                            sx={{
                                                width: 44,
                                                height: 44,
                                                borderRadius: 2,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                bgcolor: alpha(theme.palette.secondary.main, 0.1),
                                                color: 'secondary.main',
                                            }}
                                        >
                                            {section.icon}
                                        </Box>
                                        <Typography
                                            sx={{
                                                fontFamily: fontFamilyMono,
                                                fontSize: '0.8125rem',
                                                fontWeight: 600,
                                                color: 'text.secondary',
                                                letterSpacing: '0.05em',
                                            }}
                                        >
                                            {section.step}
                                        </Typography>
                                    </Box>
                                    <Typography variant="h6" sx={{ fontSize: '1.05rem', mb: 0.75 }}>
                                        {section.title}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
                                        {section.description}
                                    </Typography>
                                    <Box
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 0.5,
                                            mt: 2,
                                            color: 'text.secondary',
                                            fontSize: '0.8125rem',
                                            fontWeight: 600,
                                        }}
                                    >
                                        <span>Git</span>
                                        <ArrowForward
                                            className="workflow-arrow"
                                            sx={{ fontSize: 16, transition: 'transform 0.15s ease, color 0.15s ease' }}
                                        />
                                    </Box>
                                </CardContent>
                            </CardActionArea>
                        </Card>
                    </Grid>
                ))}
            </Grid>
        </Layout>
    );
}

export default Dashboard;
