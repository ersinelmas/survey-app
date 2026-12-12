import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Alert, Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
    Divider, FormControlLabel, Grid, IconButton, InputAdornment, Paper, Stack, Switch, Table,
    TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField,
    ToggleButton, ToggleButtonGroup, Tooltip, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import {
    Add, ArrowDownward, ArrowUpward, Assessment, AssignmentOutlined, Check, Clear, Close,
    Delete, Edit, Link as LinkIcon, Public, Search,
} from '@mui/icons-material';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import ResponsiveListCard from '../components/ResponsiveListCard';
import ConfirmDialog from '../components/ConfirmDialog';
import { CardGridSkeleton, TableSkeleton } from '../components/LoadingSkeletons';
import { getSurveysPaged, createSurvey, updateSurvey, deleteSurvey } from '../api/surveyApi';
import { getQuestions } from '../api/questionApi';
import { searchUsers } from '../api/userApi';
import type { Survey } from '../types/survey';
import type { Question } from '../types/question';
import type { UserSearchResult } from '../types/user';
import { useCrudPage } from '../hooks/useCrudPage';
import { useAuth } from '../context/useAuth';
import { useSnackbar } from '../context/useSnackbar';
import { extractErrorMessage } from '../api/errorHelper';
import { fontFamilyMono } from '../theme';
import { addDaysToDateString, formatDate, getLocalTodayDateString } from '../utils/date';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const EMAIL_EXACT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface QuestionOptionItem {
    id: string;
    text: string;
    isRequired: boolean;
}

type SurveyFilter = 'all' | 'active' | 'inactive' | 'public';

function getDateStatusLabel(survey: Survey, todayStr: string): string | null {
    const todayDate = new Date(`${todayStr}T00:00:00Z`);
    const end = new Date(`${survey.endDate.slice(0, 10)}T00:00:00Z`);
    const start = new Date(`${survey.startDate.slice(0, 10)}T00:00:00Z`);
    if (end < todayDate) return 'Süresi Doldu';
    if (start > todayDate) return 'Başlamadı';
    return null;
}

function SurveysPage() {
    useDocumentTitle('Anketler');
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const navigate = useNavigate();
    const location = useLocation();
    const shouldOpenCreate = Boolean((location.state as { openCreate?: boolean } | null)?.openCreate);
    const { isAdmin } = useAuth();
    const { showError, showSuccess } = useSnackbar();
    const [moderationScope, setModerationScope] = useState<'mine' | 'all'>('mine');
    const fetchSurveys = useCallback(
        (targetPage: number, targetPageSize: number) =>
            getSurveysPaged(targetPage, targetPageSize, isAdmin && moderationScope === 'all'),
        [isAdmin, moderationScope]
    );

    const today = getLocalTodayDateString();
    const defaultEnd = addDaysToDateString(today, 7);

    const {
        items: surveys, loading, page, setPage, pageSize, setPageSize, totalCount,
        dialogOpen, setDialogOpen, editingId, setEditingId,
        error, setError, saving, confirmDeleteId, deleting, deleteConfirmMessage,
        requestDelete, cancelDelete, confirmDelete, runSave,
    } = useCrudPage<Survey>({
        fetchPage: fetchSurveys,
        remove: deleteSurvey,
        deleteConfirmMessage: 'Bu anketi silmek istediğinize emin misiniz?',
        deleteSuccessMessage: 'Anket silindi.',
        initialDialogOpen: shouldOpenCreate,
    });

    const [questions, setQuestions] = useState<Question[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<SurveyFilter>('all');
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [startDate, setStartDate] = useState(shouldOpenCreate ? today : '');
    const [endDate, setEndDate] = useState(shouldOpenCreate ? defaultEnd : '');
    const [isActive, setIsActive] = useState(true);
    const [isPublic, setIsPublic] = useState(false);
    const [requireLoginForPublicResponses, setRequireLoginForPublicResponses] = useState(false);
    const [selectedQuestions, setSelectedQuestions] = useState<QuestionOptionItem[]>([]);
    const [selectedUsers, setSelectedUsers] = useState<UserSearchResult[]>([]);
    const [userSearchInput, setUserSearchInput] = useState('');
    const [userSearchResults, setUserSearchResults] = useState<UserSearchResult[]>([]);
    const [userSearchLoading, setUserSearchLoading] = useState(false);

    useEffect(() => {
        if (shouldOpenCreate) {
            navigate(location.pathname, { replace: true, state: null });
        }
    }, [shouldOpenCreate, navigate, location.pathname]);

    useEffect(() => {
        const query = userSearchInput.trim();
        const controller = new AbortController();

        const timeout = setTimeout(() => {
            if (!EMAIL_EXACT_REGEX.test(query)) {
                setUserSearchResults([]);
                setUserSearchLoading(false);
                return;
            }
            setUserSearchLoading(true);
            searchUsers(query, controller.signal)
                .then((results) => {
                    if (!controller.signal.aborted) {
                        setUserSearchResults(results);
                    }
                })
                .catch((err) => {
                    if (!controller.signal.aborted && !axios.isCancel(err)) {
                        showError(extractErrorMessage(err));
                    }
                })
                .finally(() => {
                    if (!controller.signal.aborted) {
                        setUserSearchLoading(false);
                    }
                });
        }, 300);

        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [userSearchInput, showError]);

    useEffect(() => {
        let active = true;
        getQuestions()
            .then((data) => {
                if (active) setQuestions(data);
            })
            .catch((err) => {
                if (active) showError(extractErrorMessage(err));
            });
        return () => {
            active = false;
        };
    }, [showError]);

    const filteredSurveys = useMemo(() => {
        const q = searchQuery.trim().toLocaleLowerCase('tr');
        return surveys.filter((survey) => {
            if (statusFilter === 'active' && !survey.isActive) return false;
            if (statusFilter === 'inactive' && survey.isActive) return false;
            if (statusFilter === 'public' && !survey.isPublic) return false;
            if (!q) return true;
            return survey.title.toLocaleLowerCase('tr').includes(q);
        });
    }, [surveys, searchQuery, statusFilter]);

    const copyPublicLink = async (surveyId: string) => {
        const link = `${window.location.origin}/public/surveys/${surveyId}`;
        try {
            await navigator.clipboard.writeText(link);
            setCopiedId(surveyId);
            showSuccess('Herkese açık anket linki kopyalandı.');
            setTimeout(() => {
                setCopiedId((prev) => (prev === surveyId ? null : prev));
            }, 2000);
        } catch {
            showError('Link kopyalanamadı.');
        }
    };

    const openCreateDialog = () => {
        setEditingId(null);
        setTitle('');
        setDescription('');
        setStartDate(today);
        setEndDate(defaultEnd);
        setIsActive(true);
        setIsPublic(false);
        setRequireLoginForPublicResponses(false);
        setSelectedQuestions([]);
        setSelectedUsers([]);
        setUserSearchInput('');
        setUserSearchResults([]);
        setError('');
        setDialogOpen(true);
    };

    const openEditDialog = (survey: Survey) => {
        setEditingId(survey.id);
        setTitle(survey.title);
        setDescription(survey.description);
        setStartDate(survey.startDate.slice(0, 10));
        setEndDate(survey.endDate.slice(0, 10));
        setIsActive(survey.isActive);
        setIsPublic(survey.isPublic);
        setRequireLoginForPublicResponses(survey.requireLoginForPublicResponses);
        setSelectedQuestions(
            [...survey.questions]
                .sort((a, b) => a.order - b.order)
                .map((q) => {
                    const full = questions.find((item) => item.id === q.questionId);
                    return full
                        ? { id: full.id, text: full.text, isRequired: q.isRequired }
                        : { id: q.questionId, text: q.questionText, isRequired: q.isRequired };
                })
        );
        setSelectedUsers(survey.assignedUsers.map((u) => ({ id: u.userId, email: u.email })));
        setUserSearchInput('');
        setUserSearchResults([]);
        setError('');
        setDialogOpen(true);
    };

    const moveSelectedQuestion = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= selectedQuestions.length) return;
        const copy = [...selectedQuestions];
        const [item] = copy.splice(index, 1);
        copy.splice(target, 0, item);
        setSelectedQuestions(copy);
    };

    const toggleQuestionRequired = (questionId: string) => {
        setSelectedQuestions((prev) =>
            prev.map((q) => (q.id === questionId ? { ...q, isRequired: !q.isRequired } : q))
        );
    };

    const removeSelectedQuestion = (questionId: string) => {
        setSelectedQuestions((prev) => prev.filter((q) => q.id !== questionId));
    };

    const applyDurationDays = (days: number) => {
        const base = startDate || today;
        if (!startDate) setStartDate(base);
        setEndDate(addDaysToDateString(base, days));
    };

    const handleSave = () => {
        if (!startDate || !endDate) {
            setError('Lütfen başlangıç ve bitiş tarihlerini seçin.');
            return;
        }
        if (selectedQuestions.length === 0) {
            setError('En az bir soru seçmelisiniz.');
            return;
        }
        runSave(
            async () => {
                const payload = {
                    title,
                    description,
                    startDate: `${startDate}T00:00:00.000Z`,
                    endDate: `${endDate}T23:59:59.999Z`,
                    isActive,
                    isPublic,
                    requireLoginForPublicResponses: isPublic && requireLoginForPublicResponses,
                    questionIds: selectedQuestions.map((q) => q.id),
                    questions: selectedQuestions.map((q) => ({ questionId: q.id, isRequired: q.isRequired })),
                    assignedUserIds: selectedUsers.map((u) => u.id),
                };
                if (editingId) {
                    await updateSurvey(editingId, payload);
                } else {
                    await createSurvey(payload);
                }
            },
            editingId ? 'Anket güncellendi.' : 'Anket oluşturuldu.'
        );
    };

    const renderStatusChips = (survey: Survey) => {
        const dateStatus = getDateStatusLabel(survey, today);
        return (
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                <Chip
                    label={survey.isActive ? 'Aktif' : 'Pasif'}
                    color={survey.isActive ? 'success' : 'default'}
                    size="small"
                />
                {survey.isPublic && (
                    <Chip
                        icon={<Public sx={{ fontSize: 14 }} />}
                        label="Herkese Açık"
                        color="secondary"
                        variant="outlined"
                        size="small"
                    />
                )}
                {dateStatus && (
                    <Chip
                        label={dateStatus}
                        color="warning"
                        variant="outlined"
                        size="small"
                    />
                )}
            </Box>
        );
    };

    const renderActions = (survey: Survey) => {
        const isCopied = copiedId === survey.id;
        return (
            <>
                {survey.isPublic && (
                    <Tooltip title={isCopied ? 'Kopyalandı!' : 'Herkese açık linki kopyala'}>
                        <IconButton
                            size="small"
                            color={isCopied ? 'secondary' : 'default'}
                            onClick={() => copyPublicLink(survey.id)}
                            aria-label={`${survey.title} herkese açık linkini kopyala`}
                        >
                            {isCopied ? <Check fontSize="small" /> : <LinkIcon fontSize="small" />}
                        </IconButton>
                    </Tooltip>
                )}
                <Tooltip title="Raporu görüntüle">
                    <IconButton
                        size="small"
                        aria-label={`${survey.title} raporunu görüntüle`}
                        onClick={() => navigate(`/surveys/${survey.id}/report`)}
                    >
                        <Assessment fontSize="small" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Düzenle">
                    <IconButton
                        size="small"
                        aria-label={`${survey.title} anketini düzenle`}
                        onClick={() => openEditDialog(survey)}
                    >
                        <Edit fontSize="small" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Sil">
                    <IconButton
                        size="small"
                        aria-label={`${survey.title} anketini sil`}
                        onClick={() => requestDelete(survey.id)}
                        sx={{ '&:hover': { color: 'error.main' } }}
                    >
                        <Delete fontSize="small" />
                    </IconButton>
                </Tooltip>
            </>
        );
    };

    const questionOptions: QuestionOptionItem[] = questions.map((q) => ({ id: q.id, text: q.text, isRequired: true }));
    const requiredQuestionsCount = selectedQuestions.filter((q) => q.isRequired).length;
    const optionalQuestionsCount = selectedQuestions.length - requiredQuestionsCount;
    const hasActiveFilter = searchQuery.trim().length > 0 || statusFilter !== 'all';

    const showOwnerColumn = isAdmin && moderationScope === 'all';

    return (
        <Layout>
            <PageHeader
                title="Anketler"
                subtitle="Anketlerinizi yayınlayın, katılımcı atayın ve sonuç raporlarını inceleyin."
                badge={!loading && totalCount > 0 ? <Chip label={`${totalCount} anket`} size="small" /> : undefined}
                action={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        {isAdmin && (
                            <ToggleButtonGroup
                                exclusive
                                size="small"
                                value={moderationScope}
                                aria-label="Anket kapsamı"
                                onChange={(_, val: 'mine' | 'all' | null) => {
                                    if (val) {
                                        setModerationScope(val);
                                        setPage(1);
                                    }
                                }}
                            >
                                <ToggleButton value="mine" sx={{ textTransform: 'none' }}>
                                    Benim Anketlerim
                                </ToggleButton>
                                <ToggleButton value="all" sx={{ textTransform: 'none' }}>
                                    Tüm Anketler
                                </ToggleButton>
                            </ToggleButtonGroup>
                        )}
                        <Button variant="contained" startIcon={<Add />} onClick={openCreateDialog}>
                            Yeni Anket
                        </Button>
                    </Box>
                }
            />

            {!loading && totalCount > 0 && (
                <Box
                    sx={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 1.5,
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        mb: 2,
                    }}
                >
                    <TextField
                        size="small"
                        placeholder="Anket başlığı ara..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        sx={{ minWidth: { xs: '100%', sm: 260 } }}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <Search fontSize="small" color="action" />
                                    </InputAdornment>
                                ),
                                endAdornment: searchQuery ? (
                                    <InputAdornment position="end">
                                        <IconButton
                                            size="small"
                                            aria-label="Aramayı temizle"
                                            onClick={() => setSearchQuery('')}
                                        >
                                            <Clear fontSize="small" />
                                        </IconButton>
                                    </InputAdornment>
                                ) : undefined,
                            },
                        }}
                    />
                    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                        {(
                            [
                                { value: 'all', label: 'Tümü' },
                                { value: 'active', label: 'Aktif' },
                                { value: 'inactive', label: 'Pasif' },
                                { value: 'public', label: 'Herkese Açık' },
                            ] as { value: SurveyFilter; label: string }[]
                        ).map((filter) => (
                            <Chip
                                key={filter.value}
                                label={filter.label}
                                size="small"
                                clickable
                                color={statusFilter === filter.value ? 'secondary' : 'default'}
                                variant={statusFilter === filter.value ? 'filled' : 'outlined'}
                                onClick={() => setStatusFilter(filter.value)}
                            />
                        ))}
                    </Stack>
                </Box>
            )}

            {loading ? (
                isMobile ? <CardGridSkeleton count={3} /> : <TableSkeleton rows={5} columns={5} />
            ) : totalCount === 0 ? (
                <EmptyState
                    icon={<AssignmentOutlined />}
                    title="Henüz bir anket oluşturulmamış"
                    description="Sorularınızı bir araya getirip ilk anketinizi yayınlayın."
                    actionLabel="İlk Anketi Oluştur"
                    onAction={openCreateDialog}
                />
            ) : filteredSurveys.length === 0 && hasActiveFilter ? (
                <EmptyState
                    icon={<Search />}
                    title="Eşleşen anket bulunamadı"
                    description="Bu sayfadaki kayıtlarda arama veya durum filtrenize uyan anket yok."
                    actionLabel="Filtreyi Temizle"
                    onAction={() => {
                        setSearchQuery('');
                        setStatusFilter('all');
                    }}
                />
            ) : (
                <>
                    {isMobile ? (
                        <Box>
                            {filteredSurveys.map((survey) => (
                                <ResponsiveListCard
                                    key={survey.id}
                                    title={survey.title}
                                    fields={[
                                        ...(showOwnerColumn
                                            ? [{ label: 'SAHİBİ', value: survey.ownerEmail ?? '—' }]
                                            : []),
                                        {
                                            label: 'TARİH ARALIĞI',
                                            value: (
                                                <Typography sx={{ fontFamily: fontFamilyMono, fontSize: '0.8125rem' }}>
                                                    {formatDate(survey.startDate)} - {formatDate(survey.endDate)}
                                                </Typography>
                                            ),
                                        },
                                        {
                                            label: 'DURUM',
                                            value: (
                                                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                                    {renderStatusChips(survey)}
                                                </Box>
                                            ),
                                        },
                                        {
                                            label: 'SORU / KULLANICI',
                                            value: `${survey.questions.length} soru · ${survey.assignedUsers.length} kişi`,
                                        },
                                    ]}
                                    actions={renderActions(survey)}
                                />
                            ))}
                            <Paper sx={{ mt: 1.5 }}>
                                <TablePagination
                                    component="div"
                                    count={totalCount}
                                    page={page - 1}
                                    onPageChange={(_, newPage) => setPage(newPage + 1)}
                                    rowsPerPage={pageSize}
                                    onRowsPerPageChange={(e) => setPageSize(parseInt(e.target.value, 10))}
                                    rowsPerPageOptions={[10, 20, 50]}
                                    labelRowsPerPage="Sayfa başına"
                                    labelDisplayedRows={({ from, to, count }) => `${from}-${to} / ${count}`}
                                    sx={{ '& .MuiTablePagination-toolbar': { flexWrap: 'wrap', justifyContent: 'flex-end' } }}
                                />
                            </Paper>
                        </Box>
                    ) : (
                        <Paper sx={{ overflow: 'hidden' }}>
                            <TableContainer>
                                <Table sx={{ minWidth: 680 }}>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Başlık</TableCell>
                                            {showOwnerColumn && <TableCell>Sahibi</TableCell>}
                                            <TableCell>Tarih Aralığı</TableCell>
                                            <TableCell>Durum</TableCell>
                                            <TableCell>Kapsam</TableCell>
                                            <TableCell align="right">İşlemler</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {filteredSurveys.map((survey) => (
                                            <TableRow key={survey.id}>
                                                <TableCell sx={{ fontWeight: 500 }}>{survey.title}</TableCell>
                                                {showOwnerColumn && (
                                                    <TableCell sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}>
                                                        {survey.ownerEmail ?? '—'}
                                                    </TableCell>
                                                )}
                                                <TableCell sx={{ fontFamily: fontFamilyMono, fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                                                    {formatDate(survey.startDate)} - {formatDate(survey.endDate)}
                                                </TableCell>
                                                <TableCell>{renderStatusChips(survey)}</TableCell>
                                                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                                    {survey.questions.length} soru · {survey.assignedUsers.length} kişi
                                                </TableCell>
                                                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                                    {renderActions(survey)}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                            <Divider />
                            <TablePagination
                                component="div"
                                count={totalCount}
                                page={page - 1}
                                onPageChange={(_, newPage) => setPage(newPage + 1)}
                                rowsPerPage={pageSize}
                                onRowsPerPageChange={(e) => setPageSize(parseInt(e.target.value, 10))}
                                rowsPerPageOptions={[10, 20, 50]}
                                labelRowsPerPage="Sayfa başına"
                                labelDisplayedRows={({ from, to, count }) => `${from}-${to} / ${count}`}
                            />
                        </Paper>
                    )}
                </>
            )}

            <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="md">
                <DialogTitle>{editingId ? 'Anketi Düzenle' : 'Yeni Anket'}</DialogTitle>
                <DialogContent>
                    <TextField
                        label="Başlık"
                        fullWidth
                        margin="normal"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                    <TextField
                        label="Açıklama"
                        fullWidth
                        margin="normal"
                        multiline
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />

                    <Grid container spacing={2} sx={{ mt: 0.5 }}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                label="Başlangıç Tarihi"
                                type="date"
                                fullWidth
                                slotProps={{
                                    inputLabel: { shrink: true },
                                    htmlInput: { min: editingId ? undefined : today },
                                }}
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                label="Bitiş Tarihi"
                                type="date"
                                fullWidth
                                slotProps={{
                                    inputLabel: { shrink: true },
                                    htmlInput: { min: editingId ? startDate || undefined : startDate > today ? startDate : today },
                                }}
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </Grid>
                    </Grid>
                    <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1, mb: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography variant="caption" color="text.secondary">
                            Hızlı süre:
                        </Typography>
                        {[7, 14, 30].map((days) => (
                            <Chip
                                key={days}
                                label={`+${days} gün`}
                                size="small"
                                variant="outlined"
                                clickable
                                onClick={() => applyDurationDays(days)}
                            />
                        ))}
                    </Stack>

                    <Paper variant="outlined" sx={{ p: 2, mb: 2, borderRadius: 2 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontWeight: 600 }}>
                            Yayın & Erişim Ayarları
                        </Typography>
                        <Stack spacing={0.5}>
                            <FormControlLabel
                                control={<Switch color="secondary" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />}
                                label="Aktif (katılımcılar yanıt gönderebilir)"
                            />
                            <FormControlLabel
                                control={<Switch color="secondary" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />}
                                label="Herkese açık link ile paylaş"
                            />
                            {isPublic && (
                                <FormControlLabel
                                    sx={{ pl: 3 }}
                                    control={
                                        <Switch
                                            color="secondary"
                                            checked={requireLoginForPublicResponses}
                                            onChange={(e) => setRequireLoginForPublicResponses(e.target.checked)}
                                        />
                                    }
                                    label="Yanıtlamak için üyelik gerektir"
                                />
                            )}
                        </Stack>
                    </Paper>

                    <Autocomplete
                        multiple
                        options={questionOptions}
                        getOptionLabel={(q) => q.text}
                        isOptionEqualToValue={(option, value) => option.id === value.id}
                        value={selectedQuestions}
                        onChange={(_, newValue) => {
                            const existingMap = new Map(selectedQuestions.map((q) => [q.id, q.isRequired]));
                            setSelectedQuestions(
                                newValue.map((item) => ({
                                    ...item,
                                    isRequired: existingMap.get(item.id) ?? item.isRequired ?? true,
                                }))
                            );
                        }}
                        renderInput={(params) => (
                            <TextField {...params} label="Sorular" margin="normal" placeholder="Listeden soru seçin..." />
                        )}
                    />

                    {selectedQuestions.length > 0 && (
                        <Paper variant="outlined" sx={{ p: 1.5, mt: 1, mb: 1.5, borderRadius: 2 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontWeight: 600 }}>
                                Seçili Soru Sırası ({selectedQuestions.length} · {requiredQuestionsCount} zorunlu, {optionalQuestionsCount} opsiyonel)
                            </Typography>
                            <Stack spacing={0.75}>
                                {selectedQuestions.map((question, idx) => (
                                    <Box
                                        key={question.id}
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1,
                                            px: 1.25,
                                            py: 0.75,
                                            borderRadius: 1.5,
                                            border: '1px solid',
                                            borderColor: 'divider',
                                        }}
                                    >
                                        <Typography
                                            sx={{
                                                fontFamily: fontFamilyMono,
                                                fontSize: '0.75rem',
                                                color: 'text.secondary',
                                                flexShrink: 0,
                                            }}
                                        >
                                            {String(idx + 1).padStart(2, '0')}
                                        </Typography>
                                        <Typography variant="body2" sx={{ flexGrow: 1, minWidth: 0 }} noWrap>
                                            {question.text}
                                        </Typography>
                                        <Tooltip title="Zorunlu / Opsiyonel olarak değiştir">
                                            <Chip
                                                label={question.isRequired ? 'Zorunlu' : 'Opsiyonel'}
                                                size="small"
                                                clickable
                                                color={question.isRequired ? 'secondary' : 'default'}
                                                variant={question.isRequired ? 'filled' : 'outlined'}
                                                onClick={() => toggleQuestionRequired(question.id)}
                                                sx={{ flexShrink: 0 }}
                                            />
                                        </Tooltip>
                                        <Tooltip title="Yukarı taşı">
                                            <span>
                                                <IconButton
                                                    size="small"
                                                    aria-label={`${question.text} yukarı taşı`}
                                                    onClick={() => moveSelectedQuestion(idx, -1)}
                                                    disabled={idx === 0}
                                                >
                                                    <ArrowUpward fontSize="small" />
                                                </IconButton>
                                            </span>
                                        </Tooltip>
                                        <Tooltip title="Aşağı taşı">
                                            <span>
                                                <IconButton
                                                    size="small"
                                                    aria-label={`${question.text} aşağı taşı`}
                                                    onClick={() => moveSelectedQuestion(idx, 1)}
                                                    disabled={idx === selectedQuestions.length - 1}
                                                >
                                                    <ArrowDownward fontSize="small" />
                                                </IconButton>
                                            </span>
                                        </Tooltip>
                                        <Tooltip title="Çıkar">
                                            <IconButton
                                                size="small"
                                                aria-label={`${question.text} çıkar`}
                                                onClick={() => removeSelectedQuestion(question.id)}
                                            >
                                                <Close fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    </Box>
                                ))}
                            </Stack>
                        </Paper>
                    )}

                    <Autocomplete
                        multiple
                        filterOptions={(x) => x}
                        options={userSearchResults}
                        getOptionLabel={(u) => u.email}
                        isOptionEqualToValue={(option, value) => option.id === value.id}
                        value={selectedUsers}
                        loading={userSearchLoading}
                        inputValue={userSearchInput}
                        onInputChange={(_, newInputValue) => setUserSearchInput(newInputValue)}
                        onChange={(_, newValue) => setSelectedUsers(newValue)}
                        noOptionsText={
                            !EMAIL_EXACT_REGEX.test(userSearchInput.trim())
                                ? 'Tam e-posta adresi girin (örn. kullanici@ornek.com)'
                                : 'Bu e-posta adresine sahip kullanıcı bulunamadı'
                        }
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                label="Atanacak Kullanıcılar (tam e-posta adresi)"
                                margin="normal"
                                helperText="Gizlilik gereği kullanıcının tam e-posta adresini yazarak arayın."
                            />
                        )}
                    />
                </DialogContent>
                <DialogActions sx={{ flexDirection: 'column', alignItems: 'stretch', px: 3, pb: 2 }}>
                    {error && (
                        <Alert severity="error" sx={{ mb: 1.5 }}>
                            {error}
                        </Alert>
                    )}
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                        <Button onClick={() => setDialogOpen(false)}>İptal</Button>
                        <Button variant="contained" onClick={handleSave} disabled={saving}>
                            {saving ? 'Kaydediliyor...' : 'Kaydet'}
                        </Button>
                    </Box>
                </DialogActions>
            </Dialog>

            <ConfirmDialog
                open={confirmDeleteId !== null}
                title="Anketi Sil"
                message={deleteConfirmMessage}
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={cancelDelete}
            />
        </Layout>
    );
}

export default SurveysPage;
