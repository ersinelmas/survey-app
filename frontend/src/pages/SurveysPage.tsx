import { useEffect, useState } from 'react';
import {
    Box, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
    Typography, Autocomplete, Chip, Switch, FormControlLabel, Alert, TablePagination,
    useMediaQuery, useTheme,
} from '@mui/material';
import { Add, Edit, Delete, Assessment, Link as LinkIcon } from '@mui/icons-material';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import EmptyState from '../components/EmptyState';
import ResponsiveListCard from '../components/ResponsiveListCard';
import ConfirmDialog from '../components/ConfirmDialog';
import { getSurveysPaged, createSurvey, updateSurvey, deleteSurvey } from '../api/surveyApi';
import { getQuestions } from '../api/questionApi';
import { searchUsers } from '../api/userApi';
import type { Survey } from '../types/survey';
import type { Question } from '../types/question';
import type { UserSearchResult } from '../types/user';
import { useCrudPage } from '../hooks/useCrudPage';
import { useSnackbar } from '../context/useSnackbar';
import { extractErrorMessage } from '../api/errorHelper';
import { fontFamilyMono } from '../theme';
import { formatDate, getLocalTodayDateString } from '../utils/date';

interface QuestionOptionItem {
    id: string;
    text: string;
}

function getDateStatusLabel(survey: Survey, todayStr: string): string | null {
    const todayDate = new Date(`${todayStr}T00:00:00Z`);
    const end = new Date(`${survey.endDate.slice(0, 10)}T00:00:00Z`);
    const start = new Date(`${survey.startDate.slice(0, 10)}T00:00:00Z`);
    if (end < todayDate) return 'Süresi Doldu';
    if (start > todayDate) return 'Başlamadı';
    return null;
}

function SurveysPage() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const navigate = useNavigate();
    const { showError, showSuccess } = useSnackbar();
    const {
        items: surveys, loading, page, setPage, pageSize, setPageSize, totalCount,
        dialogOpen, setDialogOpen, editingId, setEditingId,
        error, setError, saving, confirmDeleteId, deleting, deleteConfirmMessage,
        requestDelete, cancelDelete, confirmDelete, runSave,
    } = useCrudPage<Survey>({
        fetchPage: getSurveysPaged,
        remove: deleteSurvey,
        deleteConfirmMessage: 'Bu anketi silmek istediğinize emin misiniz?',
    });
    const [questions, setQuestions] = useState<Question[]>([]);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [isActive, setIsActive] = useState(true);
    const [isPublic, setIsPublic] = useState(false);
    const [requireLoginForPublicResponses, setRequireLoginForPublicResponses] = useState(false);
    const [selectedQuestions, setSelectedQuestions] = useState<QuestionOptionItem[]>([]);
    const [selectedUsers, setSelectedUsers] = useState<UserSearchResult[]>([]);
    const [userSearchInput, setUserSearchInput] = useState('');
    const [userSearchResults, setUserSearchResults] = useState<UserSearchResult[]>([]);
    const [userSearchLoading, setUserSearchLoading] = useState(false);

    const today = getLocalTodayDateString();

    useEffect(() => {
        const query = userSearchInput.trim();
        const controller = new AbortController();

        const timeout = setTimeout(() => {
            if (query.length < 3) {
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

    const copyPublicLink = async (surveyId: string) => {
        const link = `${window.location.origin}/public/surveys/${surveyId}`;
        try {
            await navigator.clipboard.writeText(link);
            showSuccess('Link kopyalandı.');
        } catch {
            showError('Link kopyalanamadı.');
        }
    };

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

    const openCreateDialog = () => {
        setEditingId(null);
        setTitle('');
        setDescription('');
        setStartDate('');
        setEndDate('');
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
                        ? { id: full.id, text: full.text }
                        : { id: q.questionId, text: q.questionText };
                })
        );
        setSelectedUsers(survey.assignedUsers.map((u) => ({ id: u.userId, email: u.email })));
        setUserSearchInput('');
        setUserSearchResults([]);
        setError('');
        setDialogOpen(true);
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
        runSave(async () => {
            const payload = {
                title,
                description,
                startDate: `${startDate}T00:00:00.000Z`,
                endDate: `${endDate}T23:59:59.999Z`,
                isActive,
                isPublic,
                requireLoginForPublicResponses: isPublic && requireLoginForPublicResponses,
                questionIds: selectedQuestions.map((q) => q.id),
                assignedUserIds: selectedUsers.map((u) => u.id),
            };
            if (editingId) {
                await updateSurvey(editingId, payload);
            } else {
                await createSurvey(payload);
            }
        });
    };

    const renderActions = (survey: Survey) => (
        <>
            {survey.isPublic && (
                <IconButton
                    onClick={() => copyPublicLink(survey.id)}
                    aria-label={`${survey.title} herkese açık linkini kopyala`}
                    title="Herkese açık linki kopyala"
                >
                    <LinkIcon fontSize="small" />
                </IconButton>
            )}
            <IconButton aria-label={`${survey.title} raporunu görüntüle`} onClick={() => navigate(`/surveys/${survey.id}/report`)}>
                <Assessment fontSize="small" />
            </IconButton>
            <IconButton aria-label={`${survey.title} anketini düzenle`} onClick={() => openEditDialog(survey)}>
                <Edit fontSize="small" />
            </IconButton>
            <IconButton aria-label={`${survey.title} anketini sil`} onClick={() => requestDelete(survey.id)}>
                <Delete fontSize="small" />
            </IconButton>
        </>
    );

    const questionOptions: QuestionOptionItem[] = questions.map((q) => ({ id: q.id, text: q.text }));

    return (
        <Layout>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1, mb: 2 }}>
                <Typography variant="h5" component="h1">Anketler</Typography>
                <Button variant="contained" startIcon={<Add />} onClick={openCreateDialog}>
                    Yeni Anket
                </Button>
            </Box>

            {loading ? (
                <Typography color="text.secondary">Yükleniyor...</Typography>
            ) : totalCount === 0 ? (
                <EmptyState message="Henüz bir anket oluşturulmamış." />
            ) : (
                <>
                    {isMobile ? (
                        <Box>
                            {surveys.map((survey) => {
                                const dateStatus = getDateStatusLabel(survey, today);
                                return (
                                    <ResponsiveListCard
                                        key={survey.id}
                                        title={survey.title}
                                        fields={[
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
                                                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                                        <Chip
                                                            label={survey.isActive ? 'Aktif' : 'Pasif'}
                                                            color={survey.isActive ? 'success' : 'default'}
                                                            size="small"
                                                        />
                                                        {dateStatus && (
                                                            <Chip
                                                                label={dateStatus}
                                                                color="warning"
                                                                variant="outlined"
                                                                size="small"
                                                            />
                                                        )}
                                                    </Box>
                                                ),
                                            },
                                            {
                                                label: 'SORU / KULLANICI',
                                                value: `${survey.questions.length} soru / ${survey.assignedUsers.length} kullanıcı`,
                                            },
                                        ]}
                                        actions={renderActions(survey)}
                                    />
                                );
                            })}
                        </Box>
                    ) : (
                        <TableContainer component={Paper}>
                            <Table sx={{ minWidth: 650 }}>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>BAŞLIK</TableCell>
                                        <TableCell>TARİH ARALIĞI</TableCell>
                                        <TableCell>DURUM</TableCell>
                                        <TableCell>SORU / KULLANICI</TableCell>
                                        <TableCell align="right">İŞLEMLER</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {surveys.map((survey) => {
                                        const dateStatus = getDateStatusLabel(survey, today);
                                        return (
                                            <TableRow key={survey.id}>
                                                <TableCell>{survey.title}</TableCell>
                                                <TableCell sx={{ fontFamily: fontFamilyMono, fontSize: '0.8125rem' }}>
                                                    {formatDate(survey.startDate)} - {formatDate(survey.endDate)}
                                                </TableCell>
                                                <TableCell>
                                                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                                                        <Chip
                                                            label={survey.isActive ? 'Aktif' : 'Pasif'}
                                                            color={survey.isActive ? 'success' : 'default'}
                                                            size="small"
                                                        />
                                                        {dateStatus && (
                                                            <Chip
                                                                label={dateStatus}
                                                                color="warning"
                                                                variant="outlined"
                                                                size="small"
                                                            />
                                                        )}
                                                    </Box>
                                                </TableCell>
                                                <TableCell>
                                                    {survey.questions.length} soru / {survey.assignedUsers.length} kullanıcı
                                                </TableCell>
                                                <TableCell align="right">{renderActions(survey)}</TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                    <Paper sx={{ mt: { xs: 1.5, sm: 0 } }}>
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
                            sx={{
                                '& .MuiTablePagination-toolbar': {
                                    flexWrap: 'wrap',
                                    justifyContent: 'flex-end',
                                },
                            }}
                        />
                    </Paper>
                </>
            )}

            <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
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
                    <TextField
                        label="Başlangıç Tarihi"
                        type="date"
                        fullWidth
                        margin="normal"
                        slotProps={{
                            inputLabel: { shrink: true },
                            htmlInput: { min: editingId ? undefined : today },
                        }}
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                    />
                    <TextField
                        label="Bitiş Tarihi"
                        type="date"
                        fullWidth
                        margin="normal"
                        slotProps={{
                            inputLabel: { shrink: true },
                            htmlInput: { min: editingId ? startDate || undefined : startDate > today ? startDate : today },
                        }}
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                    />
                    <FormControlLabel
                        control={<Switch checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />}
                        label="Aktif"
                    />
                    <FormControlLabel
                        control={<Switch checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />}
                        label="Herkese açık link ile paylaş"
                    />
                    {isPublic && (
                        <FormControlLabel
                            sx={{ ml: 2 }}
                            control={
                                <Switch
                                    checked={requireLoginForPublicResponses}
                                    onChange={(e) => setRequireLoginForPublicResponses(e.target.checked)}
                                />
                            }
                            label="Yanıtlamak için üyelik gerektir"
                        />
                    )}
                    <Autocomplete
                        multiple
                        options={questionOptions}
                        getOptionLabel={(q) => q.text}
                        isOptionEqualToValue={(option, value) => option.id === value.id}
                        value={selectedQuestions}
                        onChange={(_, newValue) => setSelectedQuestions(newValue)}
                        renderInput={(params) => (
                            <TextField {...params} label="Sorular (seçim sırası = anket sırası)" margin="normal" />
                        )}
                    />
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
                            userSearchInput.trim().length < 3
                                ? 'Aramak için en az 3 karakter yazın'
                                : 'Kullanıcı bulunamadı'
                        }
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                label="Atanacak Kullanıcılar (email ile ara)"
                                margin="normal"
                                helperText="Kullanıcının email adresinden en az 3 karakter yazarak arayın."
                            />
                        )}
                    />
                </DialogContent>
                <DialogActions sx={{ flexDirection: 'column', alignItems: 'stretch', px: 3, pb: 2 }}>
                    {error && (
                        <Alert severity="error" sx={{ mb: 1 }}>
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
