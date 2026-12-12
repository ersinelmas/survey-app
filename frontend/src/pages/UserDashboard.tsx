import { useEffect, useState } from 'react';
import {
    Typography, Card, CardContent, CardActions, Button, Grid, Chip,
} from '@mui/material';
import { EventAvailable } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import EmptyState from '../components/EmptyState';
import { getMyActiveSurveys } from '../api/surveyFillingApi';
import type { AssignedSurvey } from '../types/surveyFilling';
import { useSnackbar } from '../context/useSnackbar';
import { extractErrorMessage } from '../api/errorHelper';
import { fontFamilyMono } from '../theme';
import { daysUntilUtc, formatDate } from '../utils/date';

function UserDashboard() {
    const navigate = useNavigate();
    const { showError } = useSnackbar();
    const [surveys, setSurveys] = useState<AssignedSurvey[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        getMyActiveSurveys()
            .then((data) => {
                if (active) setSurveys(data);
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
            <Typography variant="h5" component="h1" sx={{ mb: 1 }}>
                Doldurmanız Gereken Anketler
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Size atanan ve son tarihi geçmemiş anketler burada listelenir.
            </Typography>

            {loading && <Typography color="text.secondary">Yükleniyor...</Typography>}

            {!loading && surveys.length === 0 && (
                <EmptyState message="Şu anda doldurmanız gereken bir anket bulunmuyor." />
            )}

            <Grid container spacing={2}>
                {surveys.map((survey) => {
                    const remaining = daysUntilUtc(survey.endDate);
                    const urgent = remaining <= 3;
                    return (
                        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={survey.surveyId}>
                            <Card sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                                <CardContent sx={{ flexGrow: 1 }}>
                                    <Typography variant="h6" sx={{ mb: 0.5 }}>{survey.title}</Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                        {survey.description}
                                    </Typography>
                                    <Chip
                                        icon={<EventAvailable sx={{ fontSize: 16 }} />}
                                        size="small"
                                        variant="outlined"
                                        color={urgent ? 'warning' : 'default'}
                                        label={
                                            <span style={{ fontFamily: fontFamilyMono, fontSize: '0.75rem' }}>
                                                {formatDate(survey.endDate)} · {remaining >= 0 ? `${remaining} gün kaldı` : 'süre doldu'}
                                            </span>
                                        }
                                    />
                                </CardContent>
                                <CardActions sx={{ px: 2, pb: 2 }}>
                                    <Button
                                        size="small"
                                        variant="contained"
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
        </Layout>
    );
}

export default UserDashboard;
