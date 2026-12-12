import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    alpha, Box, Button, Chip, Divider, Grid, Paper, Stack, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Typography, useTheme,
} from '@mui/material';
import { DownloadOutlined, ExpandLess, ExpandMore, Public } from '@mui/icons-material';
import Layout from '../components/Layout';
import PageHeader from '../components/PageHeader';
import CompletionRing from '../components/CompletionRing';
import { ReportSkeleton } from '../components/LoadingSkeletons';
import { getSurveyReport } from '../api/surveyApi';
import type { SurveyReport } from '../types/survey';
import { useSnackbar } from '../context/useSnackbar';
import { extractErrorMessage } from '../api/errorHelper';
import { fontFamilyMono } from '../theme';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { computeAnswerDistribution, exportReportToCsv } from '../utils/reportUtils';

function SurveyReportPage() {
    const theme = useTheme();
    const { surveyId } = useParams<{ surveyId: string }>();
    const navigate = useNavigate();
    const { showError, showSuccess } = useSnackbar();
    const [report, setReport] = useState<SurveyReport | null>(null);
    const [loading, setLoading] = useState(true);
    const [expandedTables, setExpandedTables] = useState<Record<string, boolean>>({});

    useDocumentTitle(report ? `${report.title} · Rapor` : 'Anket Raporu');

    useEffect(() => {
        if (!surveyId) return;
        let active = true;

        getSurveyReport(surveyId)
            .then((data) => {
                if (active) setReport(data);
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
    }, [surveyId, showError]);

    const handleDownloadCsv = () => {
        if (!report) return;
        exportReportToCsv(report);
        showSuccess('Rapor CSV olarak indirildi.');
    };

    const toggleTable = (questionId: string, currentlyOpen: boolean) => {
        setExpandedTables((prev) => ({ ...prev, [questionId]: !currentlyOpen }));
    };

    if (loading) {
        return (
            <Layout>
                <PageHeader title="Anket Raporu" backLabel="Anketlere Dön" onBack={() => navigate('/surveys')} />
                <ReportSkeleton />
            </Layout>
        );
    }

    if (!report) {
        return (
            <Layout>
                <PageHeader title="Rapor Bulunamadı" backLabel="Anketlere Dön" onBack={() => navigate('/surveys')} />
                <Typography color="error">Rapor bulunamadı veya görüntüleme yetkiniz yok.</Typography>
            </Layout>
        );
    }

    const hasAssignments = report.totalAssigned > 0;
    const completionRate = hasAssignments
        ? Math.round((report.totalCompleted / report.totalAssigned) * 100)
        : 0;

    return (
        <Layout>
            <PageHeader
                title={`${report.title} · Raporu`}
                subtitle="Katılım özeti ve soru bazında yanıt dağılımı"
                badge={!hasAssignments ? <Chip icon={<Public sx={{ fontSize: 14 }} />} label="Herkese Açık Yanıtlar" size="small" color="secondary" variant="outlined" /> : undefined}
                backLabel="Anketlere Dön"
                onBack={() => navigate('/surveys')}
                action={
                    <Button
                        variant="outlined"
                        startIcon={<DownloadOutlined />}
                        onClick={handleDownloadCsv}
                        disabled={report.totalRespondents === 0}
                    >
                        CSV İndir
                    </Button>
                }
            />

            <Paper
                sx={{
                    p: { xs: 2.5, sm: 3 },
                    mb: 3,
                    display: 'flex',
                    alignItems: 'center',
                    gap: { xs: 3, sm: 5 },
                    flexWrap: 'wrap',
                }}
            >
                {hasAssignments && <CompletionRing percent={completionRate} size={128} />}
                <Box sx={{ display: 'flex', gap: { xs: 3, sm: 5 }, flexWrap: 'wrap', flexGrow: 1 }}>
                    {hasAssignments && (
                        <>
                            <Box>
                                <Typography sx={{ fontFamily: fontFamilyMono, fontSize: '2rem', fontWeight: 600, lineHeight: 1 }}>
                                    {report.totalAssigned}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                                    Atanan Kullanıcı
                                </Typography>
                            </Box>
                            <Box>
                                <Typography
                                    sx={{ fontFamily: fontFamilyMono, fontSize: '2rem', fontWeight: 600, lineHeight: 1, color: 'secondary.main' }}
                                >
                                    {report.totalCompleted}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                                    Tamamlayan
                                </Typography>
                            </Box>
                            <Box>
                                <Typography sx={{ fontFamily: fontFamilyMono, fontSize: '2rem', fontWeight: 600, lineHeight: 1 }}>
                                    {report.pendingUsers.length}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                                    Bekleyen
                                </Typography>
                            </Box>
                        </>
                    )}
                    <Box>
                        <Typography
                            sx={{
                                fontFamily: fontFamilyMono,
                                fontSize: '2rem',
                                fontWeight: 600,
                                lineHeight: 1,
                                color: hasAssignments ? 'text.primary' : 'secondary.main',
                            }}
                        >
                            {report.totalRespondents}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                            Toplam Yanıt
                        </Typography>
                    </Box>
                </Box>
            </Paper>

            {hasAssignments && (
                <Grid container spacing={2} sx={{ mb: 4 }}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <Paper sx={{ p: 2.5, height: '100%' }}>
                            <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600, mb: 1.5 }}>
                                Tamamlayanlar ({report.completedByUsers.length})
                            </Typography>
                            {report.completedByUsers.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">
                                    Henüz kimse tamamlamadı.
                                </Typography>
                            ) : (
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                                    {report.completedByUsers.map((u) => (
                                        <Chip
                                            key={u.userId}
                                            label={u.email}
                                            size="small"
                                            color="secondary"
                                        />
                                    ))}
                                </Box>
                            )}
                        </Paper>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <Paper sx={{ p: 2.5, height: '100%' }}>
                            <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600, mb: 1.5 }}>
                                Bekleyenler ({report.pendingUsers.length})
                            </Typography>
                            {report.pendingUsers.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">
                                    Atanan tüm kullanıcılar tamamladı.
                                </Typography>
                            ) : (
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                                    {report.pendingUsers.map((u) => (
                                        <Chip
                                            key={u.userId}
                                            label={u.email}
                                            variant="outlined"
                                            size="small"
                                        />
                                    ))}
                                </Box>
                            )}
                        </Paper>
                    </Grid>
                </Grid>
            )}

            <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
                Soru Bazında Cevaplar
            </Typography>
            <Stack spacing={2.5}>
                {report.questionSummaries.map((q, index) => {
                    const { items: distribution, shouldShowChart } = computeAnswerDistribution(q.userAnswers);
                    const defaultTableOpen = !shouldShowChart || q.userAnswers.length <= 10;
                    const isTableOpen = expandedTables[q.questionId] ?? defaultTableOpen;

                    return (
                        <Paper key={q.questionId} sx={{ overflow: 'hidden' }}>
                            <Box
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 1.5,
                                    px: 2.5,
                                    py: 1.75,
                                    bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.1 : 0.04),
                                    borderBottom: '1px solid',
                                    borderColor: 'divider',
                                    flexWrap: 'wrap',
                                }}
                            >
                                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, minWidth: 0, flexWrap: 'wrap' }}>
                                    <Typography
                                        sx={{ fontFamily: fontFamilyMono, fontSize: '0.8125rem', fontWeight: 600, color: 'text.secondary', flexShrink: 0 }}
                                    >
                                        {String(index + 1).padStart(2, '0')}
                                    </Typography>
                                    <Typography variant="h6" sx={{ fontSize: '1rem', overflowWrap: 'anywhere' }}>
                                        {q.questionText}
                                    </Typography>
                                    {q.isRemovedFromSurvey && (
                                        <Chip label="Anketten çıkarıldı" size="small" color="warning" variant="outlined" />
                                    )}
                                </Box>
                                <Chip label={`${q.userAnswers.length} yanıt`} size="small" variant="outlined" />
                            </Box>

                            {shouldShowChart && (
                                <Box sx={{ p: 2.5 }}>
                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5, fontWeight: 600 }}>
                                        YANIT DAĞILIMI
                                    </Typography>
                                    <Stack spacing={1.5}>
                                        {distribution.map((item) => (
                                            <Box key={item.label}>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mb: 0.5 }}>
                                                    <Typography variant="body2" sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>
                                                        {item.label}
                                                    </Typography>
                                                    <Typography
                                                        variant="body2"
                                                        sx={{ fontFamily: fontFamilyMono, flexShrink: 0, fontWeight: 600 }}
                                                    >
                                                        {item.count} (%{item.percent})
                                                    </Typography>
                                                </Box>
                                                <Box
                                                    sx={{
                                                        height: 8,
                                                        borderRadius: 4,
                                                        bgcolor: alpha(theme.palette.divider, 0.7),
                                                        overflow: 'hidden',
                                                    }}
                                                >
                                                    <Box
                                                        sx={{
                                                            height: '100%',
                                                            width: `${item.percent}%`,
                                                            bgcolor: 'secondary.main',
                                                            borderRadius: 4,
                                                            transition: 'width 0.3s ease',
                                                        }}
                                                    />
                                                </Box>
                                            </Box>
                                        ))}
                                    </Stack>

                                    {q.userAnswers.length > 0 && (
                                        <Box sx={{ mt: 2 }}>
                                            <Button
                                                size="small"
                                                endIcon={isTableOpen ? <ExpandLess /> : <ExpandMore />}
                                                onClick={() => toggleTable(q.questionId, isTableOpen)}
                                            >
                                                {isTableOpen
                                                    ? 'Bireysel Yanıtları Gizle'
                                                    : `Bireysel Yanıtları Göster (${q.userAnswers.length})`}
                                            </Button>
                                        </Box>
                                    )}
                                </Box>
                            )}

                            {isTableOpen && (
                                <>
                                    {shouldShowChart && <Divider />}
                                    <TableContainer>
                                        <Table size="small" sx={{ tableLayout: 'fixed' }}>
                                            <TableHead>
                                                <TableRow>
                                                    <TableCell sx={{ width: '42%' }}>Kullanıcı</TableCell>
                                                    <TableCell sx={{ width: '58%' }}>Cevap</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {q.userAnswers.length === 0 ? (
                                                    <TableRow>
                                                        <TableCell colSpan={2}>
                                                            <Typography variant="body2" color="text.secondary">
                                                                Henüz cevap yok.
                                                            </Typography>
                                                        </TableCell>
                                                    </TableRow>
                                                ) : (
                                                    q.userAnswers.map((a, idx) => (
                                                        <TableRow key={idx}>
                                                            <TableCell sx={{ overflowWrap: 'anywhere' }}>{a.userEmail}</TableCell>
                                                            <TableCell sx={{ overflowWrap: 'anywhere' }}>{a.answerText}</TableCell>
                                                        </TableRow>
                                                    ))
                                                )}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                </>
                            )}
                        </Paper>
                    );
                })}
            </Stack>
        </Layout>
    );
}

export default SurveyReportPage;
