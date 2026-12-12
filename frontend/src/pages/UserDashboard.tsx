import { useEffect, useState } from 'react';
import {
    Button, Card, CardActions, CardContent, Chip, Grid, Typography, Box,
} from '@mui/material';
import { ArrowForward, AssignmentTurnedInOutlined, EventAvailableOutlined } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { CardGridSkeleton } from '../components/LoadingSkeletons';
import { getMyActiveSurveys } from '../api/surveyFillingApi';
import type { AssignedSurvey } from '../types/surveyFilling';
import { useSnackbar } from '../context/useSnackbar';
import { extractErrorMessage } from '../api/errorHelper';
import { fontFamilyMono } from '../theme';
import { daysUntilUtc, formatDate } from '../utils/date';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function UserDashboard() {
    useDocumentTitle('Doldurmam Gerekenler');
    const navigate = useNavigate();
    const { showError } = useSnackbar();
    const [surveys, setSurveys] = useState<AssignedSurvey[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        getMyActiveSurveys()
            .then((data) => {
                if (active) {
                    setSurveys([...data].sort((a, b) => a.endDate.localeCompare(b.endDate)));
                }
            })
            .catch((err) => {
                if (active) showError(extractErrorMessage(err));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [showError]);

    return (
        <Layout>
            <PageHeader
                title="Doldurmanız Gereken Anketler"
                subtitle="Size atanan ve süresi devam eden anketler son tarih önceliğine göre listelenir."
                badge={!loading && surveys.length > 0 ? <Chip label={`${surveys.length} bekliyor`} size="small" color="secondary" /> : undefined}
            />

            {loading ? (
                <CardGridSkeleton count={3} />
            ) : surveys.length === 0 ? (
                <EmptyState
                    icon={<AssignmentTurnedInOutlined />}
                    title="Bekleyen anketiniz yok"
                    description="Şu anda doldurmanız gereken bir anket bulunmuyor."
                    actionLabel="Panele Dön"
                    onAction={() => navigate('/dashboard')}
                />
            ) : (
                <Grid container spacing={2.5}>
                    {surveys.map((survey) => {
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
                                        <Typography variant="h6" sx={{ fontSize: '1.05rem', mb: 0.75 }}>
                                            {survey.title}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                            {survey.description || 'Açıklama bulunmuyor.'}
                                        </Typography>
                                        <Chip
                                            icon={<EventAvailableOutlined sx={{ fontSize: 16 }} />}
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
                                            fullWidth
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
            )}
        </Layout>
    );
}

export default UserDashboard;
