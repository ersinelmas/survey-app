import { useEffect, useState } from 'react';
import {
    Box, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
    Typography, MenuItem, TablePagination, Chip, useMediaQuery, useTheme,
} from '@mui/material';
import { Add, Edit, Delete, ContentCopy, Public, PublicOff } from '@mui/icons-material';
import Layout from '../components/Layout';
import EmptyState from '../components/EmptyState';
import ResponsiveListCard from '../components/ResponsiveListCard';
import ConfirmDialog from '../components/ConfirmDialog';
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

const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
    SingleChoice: 'Tekli Seçim',
    MultipleChoice: 'Çoktan Seçmeli',
    FreeText: 'Serbest Metin',
};

function QuestionsPage() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const { isAdmin } = useAuth();
    const { showError } = useSnackbar();
    const {
        items: questions, loading, page, setPage, pageSize, setPageSize, totalCount,
        dialogOpen, setDialogOpen, editingId, setEditingId,
        error, setError, saving, confirmDeleteId, deleting, deleteConfirmMessage,
        requestDelete, cancelDelete, confirmDelete, runSave, reload,
    } = useCrudPage<Question>({
        fetchPage: getQuestionsPaged,
        remove: deleteQuestion,
        deleteConfirmMessage: 'Bu soruyu silmek istediğinize emin misiniz?',
    });
    const [templates, setTemplates] = useState<AnswerTemplate[]>([]);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [text, setText] = useState('');
    const [type, setType] = useState<QuestionType>('SingleChoice');
    const [answerTemplateId, setAnswerTemplateId] = useState('');
    const requiresTemplate = type === 'SingleChoice' || type === 'MultipleChoice';
    const canModify = (question: Question) => question.isMine || (isAdmin && question.isDefault);

    const handleDuplicate = async (id: string) => {
        if (busyId) return;
        setBusyId(id);
        try {
            await duplicateQuestion(id);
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
        runSave(async () => {
            if (editingId) {
                await updateQuestion(editingId, request);
            } else {
                await createQuestion(request);
            }
        });
    };

    const renderActions = (question: Question) => (
        <>
            {isAdmin && (question.isMine || question.isDefault) && (
                <IconButton
                    onClick={() => handleSetIsDefault(question.id, !question.isDefault)}
                    disabled={busyId === question.id}
                    aria-label={question.isDefault ? 'Varsayılanlıktan çıkar' : 'Varsayılan yap'}
                    title={question.isDefault ? 'Varsayılanlıktan çıkar' : 'Varsayılan yap'}
                >
                    {question.isDefault ? <PublicOff fontSize="small" /> : <Public fontSize="small" />}
                </IconButton>
            )}
            {canModify(question) ? (
                <>
                    <IconButton aria-label="Soruyu düzenle" onClick={() => openEditDialog(question)}>
                        <Edit fontSize="small" />
                    </IconButton>
                    <IconButton aria-label="Soruyu sil" onClick={() => requestDelete(question.id)}>
                        <Delete fontSize="small" />
                    </IconButton>
                </>
            ) : (
                <IconButton
                    aria-label="Soruyu kendime kopyala"
                    onClick={() => handleDuplicate(question.id)}
                    disabled={busyId === question.id}
                    title="Kendime kopyala"
                >
                    <ContentCopy fontSize="small" />
                </IconButton>
            )}
        </>
    );

    return (
        <Layout>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1, mb: 2 }}>
                <Typography variant="h5" component="h1">Sorular</Typography>
                <Button variant="contained" startIcon={<Add />} onClick={openCreateDialog}>
                    Yeni Soru
                </Button>
            </Box>

            {loading ? (
                <Typography color="text.secondary">Yükleniyor...</Typography>
            ) : totalCount === 0 ? (
                <EmptyState message="Henüz bir soru oluşturulmamış." />
            ) : (
                <>
                    {isMobile ? (
                        <Box>
                            {questions.map((question) => (
                                <ResponsiveListCard
                                    key={question.id}
                                    title={
                                        <>
                                            {question.text}
                                            {question.isDefault && (
                                                <Chip label="Varsayılan" size="small" sx={{ ml: 1 }} />
                                            )}
                                        </>
                                    }
                                    fields={[
                                        { label: 'TİP', value: QUESTION_TYPE_LABELS[question.type] },
                                        { label: 'CEVAP ŞABLONU', value: question.answerTemplateName ?? '—' },
                                    ]}
                                    actions={renderActions(question)}
                                />
                            ))}
                        </Box>
                    ) : (
                        <TableContainer component={Paper}>
                            <Table sx={{ minWidth: 480 }}>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>SORU METNİ</TableCell>
                                        <TableCell>TİP</TableCell>
                                        <TableCell>CEVAP ŞABLONU</TableCell>
                                        <TableCell align="right">İŞLEMLER</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {questions.map((question) => (
                                        <TableRow key={question.id}>
                                            <TableCell>
                                                {question.text}
                                                {question.isDefault && (
                                                    <Chip label="Varsayılan" size="small" sx={{ ml: 1 }} />
                                                )}
                                            </TableCell>
                                            <TableCell>{QUESTION_TYPE_LABELS[question.type]}</TableCell>
                                            <TableCell>{question.answerTemplateName ?? '—'}</TableCell>
                                            <TableCell align="right">{renderActions(question)}</TableCell>
                                        </TableRow>
                                    ))}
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
                <DialogTitle>{editingId ? 'Soruyu Düzenle' : 'Yeni Soru'}</DialogTitle>
                <DialogContent>
                    {error && <Typography color="error" sx={{ mb: 1 }}>{error}</Typography>}
                    <TextField
                        label="Soru Metni"
                        fullWidth
                        margin="normal"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                    />
                    <TextField
                        select
                        label="Soru Tipi"
                        fullWidth
                        margin="normal"
                        value={type}
                        onChange={(e) => setType(e.target.value as QuestionType)}
                    >
                        {Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) => (
                            <MenuItem key={value} value={value}>
                                {label}
                            </MenuItem>
                        ))}
                    </TextField>
                    {requiresTemplate && (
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
