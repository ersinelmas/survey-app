import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
    Alert, alpha, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
    Divider, IconButton, InputAdornment, Link, MenuItem, Paper, Stack, Table, TableBody,
    TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Tooltip,
    Typography, useMediaQuery, useTheme,
} from '@mui/material';
import {
    Add, CheckBoxOutlined, Clear, ContentCopy, Delete, Edit, HelpOutlineOutlined,
    Notes, Public, PublicOff, RadioButtonChecked, Search,
} from '@mui/icons-material';
import Layout from '../components/Layout';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import ResponsiveListCard from '../components/ResponsiveListCard';
import ConfirmDialog from '../components/ConfirmDialog';
import { CardGridSkeleton, TableSkeleton } from '../components/LoadingSkeletons';
import {
    getQuestionsPaged, createQuestion, updateQuestion, deleteQuestion, duplicateQuestion, setQuestionIsDefault,
} from '../api/questionApi';
import { getAnswerTemplates } from '../api/answerTemplateApi';
import type { Question, QuestionType } from '../types/question';
import type { AnswerTemplate } from '../types/answerTemplate';
import { useCrudPage } from '../hooks/useCrudPage';
import { useAuth } from '../context/useAuth';
import { useSnackbar } from '../context/useSnackbar';
import { extractErrorMessage } from '../api/errorHelper';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const QUESTION_TYPE_META: Record<QuestionType, { label: string; hint: string; icon: ReactNode }> = {
    SingleChoice: {
        label: 'Tekli Seçim',
        hint: 'Katılımcı yalnızca bir şık seçer',
        icon: <RadioButtonChecked fontSize="small" />,
    },
    MultipleChoice: {
        label: 'Çoktan Seçmeli',
        hint: 'Katılımcı birden fazla şık seçebilir',
        icon: <CheckBoxOutlined fontSize="small" />,
    },
    FreeText: {
        label: 'Serbest Metin',
        hint: 'Katılımcı açık uçlu yanıt yazar',
        icon: <Notes fontSize="small" />,
    },
};

type TypeFilter = 'all' | QuestionType;

function QuestionsPage() {
    useDocumentTitle('Sorular');
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const { isAdmin } = useAuth();
    const { showError, showSuccess } = useSnackbar();
    const {
        items: questions, loading, page, setPage, pageSize, setPageSize, totalCount,
        dialogOpen, setDialogOpen, editingId, setEditingId,
        error, setError, saving, confirmDeleteId, deleting, deleteConfirmMessage,
        requestDelete, cancelDelete, confirmDelete, runSave, reload,
    } = useCrudPage<Question>({
        fetchPage: getQuestionsPaged,
        remove: deleteQuestion,
        deleteConfirmMessage: 'Bu soruyu silmek istediğinize emin misiniz?',
        deleteSuccessMessage: 'Soru silindi.',
    });

    const [templates, setTemplates] = useState<AnswerTemplate[]>([]);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

    const [text, setText] = useState('');
    const [type, setType] = useState<QuestionType>('SingleChoice');
    const [answerTemplateId, setAnswerTemplateId] = useState('');
    const requiresTemplate = type === 'SingleChoice' || type === 'MultipleChoice';
    const canModify = (question: Question) => question.isMine || (isAdmin && question.isDefault);

    const selectedTemplate = useMemo(
        () => templates.find((t) => t.id === answerTemplateId) ?? null,
        [templates, answerTemplateId]
    );

    const filteredQuestions = useMemo(() => {
        const q = searchQuery.trim().toLocaleLowerCase('tr');
        return questions.filter((question) => {
            if (typeFilter !== 'all' && question.type !== typeFilter) return false;
            if (!q) return true;
            const matchesText = question.text.toLocaleLowerCase('tr').includes(q);
            const matchesTemplate = (question.answerTemplateName ?? '').toLocaleLowerCase('tr').includes(q);
            return matchesText || matchesTemplate;
        });
    }, [questions, searchQuery, typeFilter]);

    const handleDuplicate = async (id: string) => {
        if (busyId) return;
        setBusyId(id);
        try {
            await duplicateQuestion(id);
            showSuccess('Soru hesabınıza kopyalandı.');
            await reload();
        } catch (err) {
            showError(extractErrorMessage(err));
        } finally {
            setBusyId(null);
        }
    };

    const handleSetIsDefault = async (id: string, isDefault: boolean) => {
        if (busyId) return;
        setBusyId(id);
        try {
            await setQuestionIsDefault(id, isDefault);
            showSuccess(isDefault ? 'Soru varsayılan olarak işaretlendi.' : 'Soru varsayılanlıktan çıkarıldı.');
            await reload();
        } catch (err) {
            showError(extractErrorMessage(err));
        } finally {
            setBusyId(null);
        }
    };

    useEffect(() => {
        let active = true;
        getAnswerTemplates()
            .then((data) => {
                if (active) setTemplates(data);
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
        setText('');
        setType('SingleChoice');
        setAnswerTemplateId('');
        setError('');
        setDialogOpen(true);
    };

    const openEditDialog = (question: Question) => {
        setEditingId(question.id);
        setText(question.text);
        setType(question.type);
        setAnswerTemplateId(question.answerTemplateId ?? '');
        setError('');
        setDialogOpen(true);
    };

    const handleSave = () => {
        if (requiresTemplate && !answerTemplateId) {
            setError('Lütfen bir cevap şablonu seçin.');
            return;
        }
        const request = { text, type, answerTemplateId: requiresTemplate ? answerTemplateId : null };
        runSave(
            async () => {
                if (editingId) {
                    await updateQuestion(editingId, request);
                } else {
                    await createQuestion(request);
                }
            },
            editingId ? 'Soru güncellendi.' : 'Soru oluşturuldu.'
        );
    };

    const renderTypeChip = (questionType: QuestionType) => {
        const meta = QUESTION_TYPE_META[questionType];
        return (
            <Chip
                icon={meta.icon as React.ReactElement}
                label={meta.label}
                size="small"
                variant="outlined"
            />
        );
    };

    const renderActions = (question: Question) => (
        <>
            {isAdmin && (question.isMine || question.isDefault) && (
                <Tooltip title={question.isDefault ? 'Varsayılanlıktan çıkar' : 'Varsayılan yap'}>
                    <span>
                        <IconButton
                            size="small"
                            onClick={() => handleSetIsDefault(question.id, !question.isDefault)}
                            disabled={busyId === question.id}
                            aria-label={question.isDefault ? 'Varsayılanlıktan çıkar' : 'Varsayılan yap'}
                        >
                            {question.isDefault ? <PublicOff fontSize="small" /> : <Public fontSize="small" />}
                        </IconButton>
                    </span>
                </Tooltip>
            )}
            {canModify(question) ? (
                <>
                    <Tooltip title="Düzenle">
                        <IconButton size="small" aria-label="Soruyu düzenle" onClick={() => openEditDialog(question)}>
                            <Edit fontSize="small" />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Sil">
                        <IconButton
                            size="small"
                            aria-label="Soruyu sil"
                            onClick={() => requestDelete(question.id)}
                            sx={{ '&:hover': { color: 'error.main' } }}
                        >
                            <Delete fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </>
            ) : (
                <Tooltip title="Kendime kopyala">
                    <span>
                        <IconButton
                            size="small"
                            aria-label="Soruyu kendime kopyala"
                            onClick={() => handleDuplicate(question.id)}
                            disabled={busyId === question.id}
                        >
                            <ContentCopy fontSize="small" />
                        </IconButton>
                    </span>
                </Tooltip>
            )}
        </>
    );

    const hasActiveFilter = searchQuery.trim().length > 0 || typeFilter !== 'all';

    return (
        <Layout>
            <PageHeader
                title="Sorular"
                subtitle="Anketlerinize ekleyeceğiniz soruları ve cevap tiplerini yönetin."
                badge={!loading && totalCount > 0 ? <Chip label={`${totalCount} soru`} size="small" /> : undefined}
                action={
                    <Button variant="contained" startIcon={<Add />} onClick={openCreateDialog}>
                        Yeni Soru
                    </Button>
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
                        placeholder="Soru veya şablon ara..."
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
                                { value: 'SingleChoice', label: 'Tekli Seçim' },
                                { value: 'MultipleChoice', label: 'Çoktan Seçmeli' },
                                { value: 'FreeText', label: 'Serbest Metin' },
                            ] as { value: TypeFilter; label: string }[]
                        ).map((filter) => (
                            <Chip
                                key={filter.value}
                                label={filter.label}
                                size="small"
                                clickable
                                color={typeFilter === filter.value ? 'secondary' : 'default'}
                                variant={typeFilter === filter.value ? 'filled' : 'outlined'}
                                onClick={() => setTypeFilter(filter.value)}
                            />
                        ))}
                    </Stack>
                </Box>
            )}

            {loading ? (
                isMobile ? <CardGridSkeleton count={3} /> : <TableSkeleton rows={5} columns={4} />
            ) : totalCount === 0 ? (
                <EmptyState
                    icon={<HelpOutlineOutlined />}
                    title="Henüz bir soru oluşturulmamış"
                    description="Anketlerinizde kullanmak üzere ilk sorunuzu ekleyin."
                    actionLabel="İlk Soruyu Oluştur"
                    onAction={openCreateDialog}
                />
            ) : filteredQuestions.length === 0 && hasActiveFilter ? (
                <EmptyState
                    icon={<Search />}
                    title="Eşleşen soru bulunamadı"
                    description="Bu sayfadaki kayıtlarda arama veya tip filtrenize uyan soru yok."
                    actionLabel="Filtreyi Temizle"
                    onAction={() => {
                        setSearchQuery('');
                        setTypeFilter('all');
                    }}
                />
            ) : (
                <>
                    {isMobile ? (
                        <Box>
                            {filteredQuestions.map((question) => (
                                <ResponsiveListCard
                                    key={question.id}
                                    title={question.text}
                                    badge={
                                        question.isDefault ? (
                                            <Chip label="Varsayılan" size="small" color="secondary" variant="outlined" />
                                        ) : undefined
                                    }
                                    fields={[
                                        { label: 'TİP', value: renderTypeChip(question.type) },
                                        { label: 'CEVAP ŞABLONU', value: question.answerTemplateName ?? '—' },
                                    ]}
                                    actions={renderActions(question)}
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
                                <Table sx={{ minWidth: 520 }}>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Soru Metni</TableCell>
                                            <TableCell>Tip</TableCell>
                                            <TableCell>Cevap Şablonu</TableCell>
                                            <TableCell align="right">İşlemler</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {filteredQuestions.map((question) => (
                                            <TableRow key={question.id}>
                                                <TableCell sx={{ fontWeight: 500 }}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                                        <span>{question.text}</span>
                                                        {question.isDefault && (
                                                            <Chip label="Varsayılan" size="small" color="secondary" variant="outlined" />
                                                        )}
                                                    </Box>
                                                </TableCell>
                                                <TableCell>{renderTypeChip(question.type)}</TableCell>
                                                <TableCell color="text.secondary">{question.answerTemplateName ?? '—'}</TableCell>
                                                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                                    {renderActions(question)}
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

            <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
                <DialogTitle>{editingId ? 'Soruyu Düzenle' : 'Yeni Soru'}</DialogTitle>
                <DialogContent>
                    {error && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {error}
                        </Alert>
                    )}
                    <TextField
                        label="Soru Metni"
                        fullWidth
                        margin="normal"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                    />

                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5, mb: 1, fontWeight: 600 }}>
                        Soru Tipi
                    </Typography>
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
                            gap: 1,
                            mb: 1.5,
                        }}
                    >
                        {(Object.entries(QUESTION_TYPE_META) as [QuestionType, (typeof QUESTION_TYPE_META)[QuestionType]][]).map(
                            ([value, meta]) => {
                                const selected = type === value;
                                return (
                                    <Button
                                        key={value}
                                        type="button"
                                        variant="outlined"
                                        onClick={() => setType(value)}
                                        aria-pressed={selected}
                                        sx={{
                                            p: 1.25,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'flex-start',
                                            textAlign: 'left',
                                            borderColor: selected ? 'secondary.main' : 'divider',
                                            color: selected ? 'secondary.main' : 'text.primary',
                                            bgcolor: selected ? alpha(theme.palette.secondary.main, 0.08) : 'transparent',
                                        }}
                                    >
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.25 }}>
                                            {meta.icon}
                                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                                {meta.label}
                                            </Typography>
                                        </Box>
                                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 400, lineHeight: 1.3 }}>
                                            {meta.hint}
                                        </Typography>
                                    </Button>
                                );
                            }
                        )}
                    </Box>
                    {editingId && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                            Not: Daha önce yanıtlanmış bir sorunun tipi değiştirilemez.
                        </Typography>
                    )}

                    {requiresTemplate && (
                        <>
                            {templates.length === 0 ? (
                                <Alert severity="info" sx={{ mt: 1.5 }}>
                                    Henüz cevap şablonu yok.{' '}
                                    <Link component={RouterLink} to="/answer-templates" sx={{ fontWeight: 600 }}>
                                        Cevap Şablonları
                                    </Link>{' '}
                                    sayfasından ekleyebilirsiniz.
                                </Alert>
                            ) : (
                                <TextField
                                    select
                                    label="Cevap Şablonu"
                                    fullWidth
                                    margin="normal"
                                    value={answerTemplateId}
                                    onChange={(e) => setAnswerTemplateId(e.target.value)}
                                >
                                    {templates.map((template) => (
                                        <MenuItem key={template.id} value={template.id}>
                                            {template.name}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            )}

                            {selectedTemplate && (
                                <Box
                                    sx={{
                                        mt: 1,
                                        p: 1.5,
                                        borderRadius: 2,
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        bgcolor: alpha(theme.palette.primary.main, 0.03),
                                    }}
                                >
                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75, fontWeight: 600 }}>
                                        Şık Önizlemesi
                                    </Typography>
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                        {[...selectedTemplate.options]
                                            .sort((a, b) => a.order - b.order)
                                            .map((opt) => (
                                                <Chip key={opt.id} label={opt.text} size="small" variant="outlined" />
                                            ))}
                                    </Box>
                                </Box>
                            )}
                        </>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDialogOpen(false)}>İptal</Button>
                    <Button variant="contained" onClick={handleSave} disabled={saving}>
                        {saving ? 'Kaydediliyor...' : 'Kaydet'}
                    </Button>
                </DialogActions>
            </Dialog>

            <ConfirmDialog
                open={confirmDeleteId !== null}
                title="Soruyu Sil"
                message={deleteConfirmMessage}
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={cancelDelete}
            />
        </Layout>
    );
}

export default QuestionsPage;
