import { useCallback, useEffect, useRef, useState } from 'react';
import { extractErrorMessage } from '../api/errorHelper';
import { useSnackbar } from '../context/useSnackbar';
import type { PagedResult } from '../types/common';

interface UseCrudPageOptions<T> {
    fetchPage: (page: number, pageSize: number) => Promise<PagedResult<T>>;
    remove: (id: string) => Promise<void>;
    deleteConfirmMessage: string;
    deleteSuccessMessage?: string;
    initialPageSize?: number;
    initialDialogOpen?: boolean;
}

export function useCrudPage<T>({
    fetchPage,
    remove,
    deleteConfirmMessage,
    deleteSuccessMessage = 'Kayıt silindi.',
    initialPageSize = 10,
    initialDialogOpen = false,
}: UseCrudPageOptions<T>) {
    const { showError, showSuccess } = useSnackbar();
    const [items, setItems] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPageState] = useState(1);
    const [pageSize, setPageSize] = useState(initialPageSize);
    const [totalCount, setTotalCount] = useState(0);
    const [dialogOpen, setDialogOpen] = useState(initialDialogOpen);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);
    const requestSeqRef = useRef(0);

    const loadPage = useCallback(
        async (targetPage: number, targetPageSize: number) => {
            const seq = ++requestSeqRef.current;
            setLoading(true);
            try {
                const data = await fetchPage(targetPage, targetPageSize);
                if (seq !== requestSeqRef.current) return;
                setItems(data.items);
                setTotalCount(data.totalCount);
            } catch (err) {
                if (seq !== requestSeqRef.current) return;
                showError(extractErrorMessage(err));
            } finally {
                if (seq === requestSeqRef.current) {
                    setLoading(false);
                }
            }
        },
        [fetchPage, showError]
    );

    const reload = useCallback(async () => {
        await loadPage(page, pageSize);
    }, [loadPage, page, pageSize]);

    useEffect(() => {
        let active = true;
        const seq = ++requestSeqRef.current;

        fetchPage(page, pageSize)
            .then((data) => {
                if (!active || seq !== requestSeqRef.current) return;
                setItems(data.items);
                setTotalCount(data.totalCount);
            })
            .catch((err) => {
                if (!active || seq !== requestSeqRef.current) return;
                showError(extractErrorMessage(err));
            })
            .finally(() => {
                if (active && seq === requestSeqRef.current) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [fetchPage, page, pageSize, showError]);

    const setPage = useCallback((newPage: number) => {
        setLoading(true);
        setPageState(newPage);
    }, []);

    const changePageSize = useCallback((newPageSize: number) => {
        setLoading(true);
        setPageSize(newPageSize);
        setPageState(1);
    }, []);

    const requestDelete = useCallback((id: string) => {
        setConfirmDeleteId(id);
    }, []);

    const cancelDelete = useCallback(() => {
        if (!deleting) {
            setConfirmDeleteId(null);
        }
    }, [deleting]);

    const confirmDelete = useCallback(async () => {
        if (!confirmDeleteId || deleting) return;
        setDeleting(true);
        try {
            await remove(confirmDeleteId);
            setConfirmDeleteId(null);
            showSuccess(deleteSuccessMessage);
            if (items.length === 1 && page > 1) {
                setLoading(true);
                setPageState(page - 1);
            } else {
                await loadPage(page, pageSize);
            }
        } catch (err) {
            showError(extractErrorMessage(err));
        } finally {
            setDeleting(false);
        }
    }, [confirmDeleteId, deleteSuccessMessage, deleting, items.length, loadPage, page, pageSize, remove, showError, showSuccess]);

    const runSave = async (action: () => Promise<void>, successMessage?: string) => {
        if (saving) return;
        setSaving(true);
        setError('');
        try {
            await action();
            setDialogOpen(false);
            if (successMessage) {
                showSuccess(successMessage);
            }
            await reload();
        } catch (err) {
            setError(extractErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return {
        items,
        loading,
        reload,
        page,
        setPage,
        pageSize,
        setPageSize: changePageSize,
        totalCount,
        dialogOpen,
        setDialogOpen,
        editingId,
        setEditingId,
        error,
        setError,
        saving,
        confirmDeleteId,
        deleting,
        deleteConfirmMessage,
        requestDelete,
        cancelDelete,
        confirmDelete,
        runSave,
    };
}
