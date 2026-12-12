import { useMemo, useState } from 'react';
import {
    Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider,
    IconButton, InputAdornment, Paper, Stack, Table, TableBody, TableCell, TableContainer,
    TableHead, TablePagination, TableRow, TextField, Tooltip, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import {
    Add, ArrowDownward, ArrowUpward, Clear, ContentCopy, Delete, Edit, ListAltOutlined,
    Public, PublicOff, Search,
} from '@mui/icons-material';
import Layout from '../components/Layout';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import ResponsiveListCard from '../components/ResponsiveListCard';
import ConfirmDialog from '../components/ConfirmDialog';
import { CardGridSkeleton, TableSkeleton } from '../components/LoadingSkeletons';
import {
    getAnswerTemplatesPaged, createAnswerTemplate, updateAnswerTemplate, deleteAnswerTemplate,
    duplicateAnswerTemplate, setAnswerTemplateIsDefault,
} from '../api/answerTemplateApi';
import type { AnswerTemplate, UpdateAnswerOptionRequest } from '../types/answerTemplate';
import { useCrudPage } from '../hooks/useCrudPage';
import { useAuth } from '../context/useAuth';
import { useSnackbar } from '../context/useSnackbar';
import { extractErrorMessage } from '../api/errorHelper';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 10;

interface OptionFieldItem extends UpdateAnswerOptionRequest {
    clientKey: string;
}

type OwnershipFilter = 'all' | 'mine' | 'default';

const TEMPLATE_PRESETS: { label: string; name: string; options: string[] }[] = [
    { label: 'Evet / Hayır', name: 'Evet / Hayır', options: ['Evet', 'Hayır'] },
    { label: '1–5 Puan', name: '1-5 Puan Ölçeği', options: ['1 - Çok Kötü', '2 - Kötü', '3 - Orta', '4 - İyi', '5 - Mükemmel'] },
    {
        label: "5'li Likert",
        name: "5'li Katılım Ölçeği",
        options: ['Kesinlikle Katılmıyorum', 'Katılmıyorum', 'Kararsızım', 'Katılıyorum', 'Kesinlikle Katılıyorum'],
    },
    { label: "4'lü Memnuniyet", name: 'Memnuniyet Ölçeği', options: ['Hiç Memnun Değilim', 'Memnun Değilim', 'Memnunum', 'Çok Memnunum'] },
];

function createOptionKey(): string {
    return crypto.randomUUID();
}

function AnswerTemplatesPage() {
    useDocumentTitle('Cevap Şablonları');
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const { isAdmin } = useAuth();
    const { showError, showSuccess } = useSnackbar();
    const {
        items: templates, loading, page, setPage, pageSize, setPageSize, totalCount,
        dialogOpen, setDialogOpen, editingId, setEditingId,
        error, setError, saving, confirmDeleteId, deleting, deleteConfirmMessage,
        requestDelete, cancelDelete, confirmDelete, runSave, reload,
    } = useCrudPage<AnswerTemplate>({
        fetchPage: getAnswerTemplatesPaged,
        remove: deleteAnswerTemplate,
        deleteConfirmMessage: 'Bu cevap şablonunu silmek istediğinize emin misiniz?',
        deleteSuccessMessage: 'Cevap şablonu silindi.',
    });

    const [busyId, setBusyId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');

    const canModify = (template: AnswerTemplate) => template.isMine || (isAdmin && template.isDefault);

    const filteredTemplates = useMemo(() => {
        const q = searchQuery.trim().toLocaleLowerCase('tr');
        return templates.filter((template) => {
            if (ownershipFilter === 'mine' && !template.isMine) return false;
            if (ownershipFilter === 'default' && !template.isDefault) return false;
            if (!q) return true;
            const matchesName = template.name.toLocaleLowerCase('tr').includes(q);
            const matchesOption = template.options.some((o) => o.text.toLocaleLowerCase('tr').includes(q));
            return matchesName || matchesOption;
        });
    }, [templates, searchQuery, ownershipFilter]);

    const handleDuplicate = async (id: string) => {
        if (busyId) return;
        setBusyId(id);
        try {
            await duplicateAnswerTemplate(id);
            showSuccess('Şablon hesabınıza kopyalandı.');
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
            showSuccess(isDefault ? 'Şablon varsayılan olarak işaretlendi.' : 'Şablon varsayılanlıktan çıkarıldı.');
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

    const applyPreset = (preset: { name: string; options: string[] }) => {
        setName(preset.name);
        setOptions(
            preset.options.map((text, idx) => ({
                clientKey: createOptionKey(),
                id: null,
                text,
                order: idx + 1,
            }))
        );
        setError('');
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

    const moveOption = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= options.length) return;
        const copy = [...options];
        const [item] = copy.splice(index, 1);
        copy.splice(target, 0, item);
        setOptions(copy.map((o, idx) => ({ ...o, order: idx + 1 })));
    };

    const updateOptionText = (index: number, text: string) => {
        const updated = [...options];
        updated[index] = { ...updated[index], text };
        setOptions(updated);
    };

    const handleSave = () =>
        runSave(
            async () => {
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
            },
            editingId ? 'Cevap şablonu güncellendi.' : 'Cevap şablonu oluşturuldu.'
        );

    const renderActions = (template: AnswerTemplate) => (
        <>
            {isAdmin && (template.isMine || template.isDefault) && (
                <Tooltip title={template.isDefault ? 'Varsayılanlıktan çıkar' : 'Varsayılan yap'}>
                    <span>
                        <IconButton
                            size="small"
                            onClick={() => handleSetIsDefault(template.id, !template.isDefault)}
                            disabled={busyId === template.id}
                            aria-label={template.isDefault ? 'Varsayılanlıktan çıkar' : 'Varsayılan yap'}
                        >
                            {template.isDefault ? <PublicOff fontSize="small" /> : <Public fontSize="small" />}
                        </IconButton>
                    </span>
                </Tooltip>
            )}
            {canModify(template) ? (
                <>
                    <Tooltip title="Düzenle">
                        <IconButton
                            size="small"
                            aria-label={`${template.name} şablonunu düzenle`}
                            onClick={() => openEditDialog(template)}
                        >
                            <Edit fontSize="small" />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Sil">
                        <IconButton
                            size="small"
                            aria-label={`${template.name} şablonunu sil`}
                            onClick={() => requestDelete(template.id)}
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
                            aria-label={`${template.name} şablonunu kendime kopyala`}
                            onClick={() => handleDuplicate(template.id)}
                            disabled={busyId === template.id}
                        >
                            <ContentCopy fontSize="small" />
                        </IconButton>
                    </span>
                </Tooltip>
            )}
        </>
    );

    const hasActiveFilter = searchQuery.trim().length > 0 || ownershipFilter !== 'all';

    return (
        <Layout>
            <PageHeader
                title="Cevap Şablonları"
                subtitle="Çoktan seçmeli ve tekli seçim soruları için yeniden kullanılabilir şık setleri oluşturun."
                badge={!loading && totalCount > 0 ? <Chip label={`${totalCount} şablon`} size="small" /> : undefined}
                action={
                    <Button variant="contained" startIcon={<Add />} onClick={openCreateDialog}>
                        Yeni Şablon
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
                        placeholder="Şablon veya şık ara..."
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
                                { value: 'mine', label: 'Benim' },
                                { value: 'default', label: 'Varsayılan' },
                            ] as { value: OwnershipFilter; label: string }[]
                        ).map((filter) => (
                            <Chip
                                key={filter.value}
                                label={filter.label}
                                size="small"
                                clickable
                                color={ownershipFilter === filter.value ? 'secondary' : 'default'}
                                variant={ownershipFilter === filter.value ? 'filled' : 'outlined'}
                                onClick={() => setOwnershipFilter(filter.value)}
                            />
                        ))}
                    </Stack>
                </Box>
            )}

            {loading ? (
                isMobile ? <CardGridSkeleton count={3} /> : <TableSkeleton rows={5} columns={3} />
            ) : totalCount === 0 ? (
                <EmptyState
                    icon={<ListAltOutlined />}
                    title="Henüz bir cevap şablonu yok"
                    description="Anket sorularınızda kullanmak üzere ilk şık kalıbınızı oluşturun."
                    actionLabel="İlk Şablonu Oluştur"
                    onAction={openCreateDialog}
                />
            ) : filteredTemplates.length === 0 && hasActiveFilter ? (
                <EmptyState
                    icon={<Search />}
                    title="Eşleşen şablon bulunamadı"
                    description="Bu sayfadaki kayıtlarda arama veya filtre kriterinize uyan şablon yok."
                    actionLabel="Filtreyi Temizle"
                    onAction={() => {
                        setSearchQuery('');
                        setOwnershipFilter('all');
                    }}
                />
            ) : (
                <>
                    {isMobile ? (
                        <Box>
                            {filteredTemplates.map((template) => (
                                <ResponsiveListCard
                                    key={template.id}
                                    title={template.name}
                                    badge={
                                        template.isDefault ? (
                                            <Chip label="Varsayılan" size="small" color="secondary" variant="outlined" />
                                        ) : undefined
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
                                            <TableCell>Ad</TableCell>
                                            <TableCell>Şıklar</TableCell>
                                            <TableCell align="right">İşlemler</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {filteredTemplates.map((template) => (
                                            <TableRow key={template.id}>
                                                <TableCell sx={{ fontWeight: 500 }}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                                        <span>{template.name}</span>
                                                        {template.isDefault && (
                                                            <Chip label="Varsayılan" size="small" color="secondary" variant="outlined" />
                                                        )}
                                                    </Box>
                                                </TableCell>
                                                <TableCell>
                                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                                        {[...template.options]
                                                            .sort((a, b) => a.order - b.order)
                                                            .map((o) => (
                                                                <Chip key={o.id} label={o.text} size="small" variant="outlined" />
                                                            ))}
                                                    </Box>
                                                </TableCell>
                                                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                                    {renderActions(template)}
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
                <DialogTitle>{editingId ? 'Şablonu Düzenle' : 'Yeni Şablon'}</DialogTitle>
                <DialogContent>
                    {error && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {error}
                        </Alert>
                    )}

                    {!editingId && (
                        <Box sx={{ mb: 2 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontWeight: 600 }}>
                                Hızlı Başlangıç Şablonları
                            </Typography>
                            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                                {TEMPLATE_PRESETS.map((preset) => (
                                    <Chip
                                        key={preset.label}
                                        label={preset.label}
                                        size="small"
                                        variant="outlined"
                                        clickable
                                        onClick={() => applyPreset(preset)}
                                    />
                                ))}
                            </Stack>
                        </Box>
                    )}

                    <TextField
                        label="Şablon Adı"
                        fullWidth
                        margin="normal"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />

                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5, mb: 0.5, fontWeight: 600 }}>
                        Şıklar ({options.length} / {MAX_OPTIONS})
                    </Typography>

                    {options.map((option, index) => (
                        <Box key={option.clientKey} sx={{ display: 'flex', gap: 0.5, alignItems: 'center', mt: 1 }}>
                            <TextField
                                label={`Şık ${index + 1}`}
                                size="small"
                                fullWidth
                                value={option.text}
                                onChange={(e) => updateOptionText(index, e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && index === options.length - 1 && options.length < MAX_OPTIONS) {
                                        e.preventDefault();
                                        addOption();
                                    }
                                }}
                            />
                            <Tooltip title="Yukarı taşı">
                                <span>
                                    <IconButton
                                        size="small"
                                        aria-label={`Şık ${index + 1} yukarı taşı`}
                                        onClick={() => moveOption(index, -1)}
                                        disabled={index === 0}
                                    >
                                        <ArrowUpward fontSize="small" />
                                    </IconButton>
                                </span>
                            </Tooltip>
                            <Tooltip title="Aşağı taşı">
                                <span>
                                    <IconButton
                                        size="small"
                                        aria-label={`Şık ${index + 1} aşağı taşı`}
                                        onClick={() => moveOption(index, 1)}
                                        disabled={index === options.length - 1}
                                    >
                                        <ArrowDownward fontSize="small" />
                                    </IconButton>
                                </span>
                            </Tooltip>
                            <Tooltip title="Şıkkı sil">
                                <span>
                                    <IconButton
                                        size="small"
                                        aria-label={`Şık ${index + 1} sil`}
                                        onClick={() => removeOption(index)}
                                        disabled={options.length <= MIN_OPTIONS}
                                    >
                                        <Delete fontSize="small" />
                                    </IconButton>
                                </span>
                            </Tooltip>
                        </Box>
                    ))}

                    <Button
                        size="small"
                        startIcon={<Add />}
                        onClick={addOption}
                        disabled={options.length >= MAX_OPTIONS}
                        sx={{ mt: 1.5 }}
                    >
                        Şık Ekle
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
