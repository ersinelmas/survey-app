import { useState } from 'react';
import {
    Box, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
    Typography, Chip, TablePagination, useMediaQuery, useTheme,
} from '@mui/material';
import { Add, Edit, Delete, ContentCopy, Public, PublicOff } from '@mui/icons-material';
import Layout from '../components/Layout';
import EmptyState from '../components/EmptyState';
import ResponsiveListCard from '../components/ResponsiveListCard';
import ConfirmDialog from '../components/ConfirmDialog';
import {
    getAnswerTemplatesPaged, createAnswerTemplate, updateAnswerTemplate, deleteAnswerTemplate, duplicateAnswerTemplate,
    setAnswerTemplateIsDefault,
} from '../api/answerTemplateApi';
import type { AnswerTemplate, UpdateAnswerOptionRequest } from '../types/answerTemplate';
import { useCrudPage } from '../hooks/useCrudPage';
import { useAuth } from '../context/useAuth';
import { useSnackbar } from '../context/useSnackbar';
import { extractErrorMessage } from '../api/errorHelper';

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 10;

interface OptionFieldItem extends UpdateAnswerOptionRequest {
    clientKey: string;
}

function createOptionKey(): string {
    return crypto.randomUUID();
}

function AnswerTemplatesPage() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const { isAdmin } = useAuth();
    const { showError } = useSnackbar();
    const {
        items: templates, loading, page, setPage, pageSize, setPageSize, totalCount,
        dialogOpen, setDialogOpen, editingId, setEditingId,
        error, setError, saving, confirmDeleteId, deleting, deleteConfirmMessage,
        requestDelete, cancelDelete, confirmDelete, runSave, reload,
    } = useCrudPage<AnswerTemplate>({
        fetchPage: getAnswerTemplatesPaged,
        remove: deleteAnswerTemplate,
        deleteConfirmMessage: 'Bu cevap şablonunu silmek istediğinize emin misiniz?',
    });
    const [busyId, setBusyId] = useState<string | null>(null);
    const canModify = (template: AnswerTemplate) => template.isMine || (isAdmin && template.isDefault);

    const handleDuplicate = async (id: string) => {
        if (busyId) return;
        setBusyId(id);
        try {
            await duplicateAnswerTemplate(id);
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
            await setAnswerTemplateIsDefault(id, isDefault);
            await reload();
        } catch (err) {
            showError(extractErrorMessage(err));
        } finally {
            setBusyId(null);
        }
    };

    const [name, setName] = useState('');
    const [options, setOptions] = useState<OptionFieldItem[]>([
        { clientKey: createOptionKey(), id: null, text: '', order: 1 },
        { clientKey: createOptionKey(), id: null, text: '', order: 2 },
    ]);

    const openCreateDialog = () => {
        setEditingId(null);
        setName('');
        setOptions([
            { clientKey: createOptionKey(), id: null, text: '', order: 1 },
            { clientKey: createOptionKey(), id: null, text: '', order: 2 },
        ]);
        setError('');
        setDialogOpen(true);
    };

    const openEditDialog = (template: AnswerTemplate) => {
        setEditingId(template.id);
        setName(template.name);
        setOptions(
            [...template.options]
                .sort((a, b) => a.order - b.order)
                .map((o, idx) => ({ clientKey: o.id, id: o.id, text: o.text, order: idx + 1 }))
        );
        setError('');
        setDialogOpen(true);
    };

    const addOption = () => {
        if (options.length >= MAX_OPTIONS) return;
        setOptions([...options, { clientKey: createOptionKey(), id: null, text: '', order: options.length + 1 }]);
    };

    const removeOption = (index: number) => {
        if (options.length <= MIN_OPTIONS) return;
        setOptions(
            options
                .filter((_, i) => i !== index)
                .map((o, idx) => ({ ...o, order: idx + 1 }))
        );
    };

    const updateOptionText = (index: number, text: string) => {
        const updated = [...options];
        updated[index] = { ...updated[index], text };
        setOptions(updated);
    };

    const handleSave = () =>
        runSave(async () => {
            const normalizedOptions = options.map((o, idx) => ({
                id: o.id,
                text: o.text,
                order: idx + 1,
            }));
            if (editingId) {
                await updateAnswerTemplate(editingId, { name, options: normalizedOptions });
            } else {
                await createAnswerTemplate({
                    name,
                    options: normalizedOptions.map((o) => ({ text: o.text, order: o.order })),
                });
            }
        });

    const renderActions = (template: AnswerTemplate) => (
        <>
            {isAdmin && (template.isMine || template.isDefault) && (
                <IconButton
                    onClick={() => handleSetIsDefault(template.id, !template.isDefault)}
                    disabled={busyId === template.id}
                    aria-label={template.isDefault ? 'Varsayılanlıktan çıkar' : 'Varsayılan yap'}
                    title={template.isDefault ? 'Varsayılanlıktan çıkar' : 'Varsayılan yap'}
                >
                    {template.isDefault ? <PublicOff fontSize="small" /> : <Public fontSize="small" />}
                </IconButton>
            )}
            {canModify(template) ? (
                <>
                    <IconButton aria-label={`${template.name} şablonunu düzenle`} onClick={() => openEditDialog(template)}>
                        <Edit fontSize="small" />
                    </IconButton>
                    <IconButton aria-label={`${template.name} şablonunu sil`} onClick={() => requestDelete(template.id)}>
                        <Delete fontSize="small" />
                    </IconButton>
                </>
            ) : (
                <IconButton
                    aria-label={`${template.name} şablonunu kendime kopyala`}
                    onClick={() => handleDuplicate(template.id)}
                    disabled={busyId === template.id}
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
                <Typography variant="h5" component="h1">Cevap Şablonları</Typography>
                <Button variant="contained" startIcon={<Add />} onClick={openCreateDialog}>
                    Yeni Şablon
                </Button>
            </Box>

            {loading ? (
                <Typography color="text.secondary">Yükleniyor...</Typography>
            ) : totalCount === 0 ? (
                <EmptyState message="Henüz bir cevap şablonu tanımlanmamış." />
            ) : (
                <>
                    {isMobile ? (
                        <Box>
                            {templates.map((template) => (
                                <ResponsiveListCard
                                    key={template.id}
                                    title={
                                        <>
                                            {template.name}
                                            {template.isDefault && (
                                                <Chip label="Varsayılan" size="small" sx={{ ml: 1 }} />
                                            )}
                                        </>
                                    }
                                    fields={[
                                        {
                                            label: 'ŞIKLAR',
                                            value: (
                                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, justifyContent: 'flex-end' }}>
                                                    {[...template.options]
                                                        .sort((a, b) => a.order - b.order)
                                                        .map((o) => (
                                                            <Chip key={o.id} label={o.text} size="small" variant="outlined" />
                                                        ))}
                                                </Box>
                                            ),
                                        },
                                    ]}
                                    actions={renderActions(template)}
                                />
                            ))}
                        </Box>
                    ) : (
                        <TableContainer component={Paper}>
                            <Table sx={{ minWidth: 480 }}>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>AD</TableCell>
                                        <TableCell>ŞIKLAR</TableCell>
                                        <TableCell align="right">İŞLEMLER</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {templates.map((template) => (
                                        <TableRow key={template.id}>
                                            <TableCell>
                                                {template.name}
                                                {template.isDefault && (
                                                    <Chip label="Varsayılan" size="small" sx={{ ml: 1 }} />
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {[...template.options]
                                                    .sort((a, b) => a.order - b.order)
                                                    .map((o) => (
                                                        <Chip key={o.id} label={o.text} size="small" variant="outlined" sx={{ mr: 0.5, mb: 0.5 }} />
                                                    ))}
                                            </TableCell>
                                            <TableCell align="right">{renderActions(template)}</TableCell>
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
                <DialogTitle>{editingId ? 'Şablonu Düzenle' : 'Yeni Şablon'}</DialogTitle>
                <DialogContent>
                    {error && <Typography color="error" sx={{ mb: 1 }}>{error}</Typography>}
                    <TextField
                        label="Şablon Adı"
                        fullWidth
                        margin="normal"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                    {options.map((option, index) => (
                        <Box key={option.clientKey} sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 1 }}>
                            <TextField
                                label={`Şık ${index + 1}`}
                                fullWidth
                                value={option.text}
                                onChange={(e) => updateOptionText(index, e.target.value)}
                            />
                            <IconButton
                                aria-label={`Şık ${index + 1} sil`}
                                onClick={() => removeOption(index)}
                                disabled={options.length <= MIN_OPTIONS}
                            >
                                <Delete fontSize="small" />
                            </IconButton>
                        </Box>
                    ))}
                    <Button onClick={addOption} disabled={options.length >= MAX_OPTIONS} sx={{ mt: 1 }}>
                        + Şık Ekle
                    </Button>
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
                title="Şablonu Sil"
                message={deleteConfirmMessage}
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={cancelDelete}
            />
        </Layout>
    );
}

export default AnswerTemplatesPage;
