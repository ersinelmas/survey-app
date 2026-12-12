import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Snackbar, Alert, type AlertColor } from '@mui/material';
import { SnackbarContext } from './snackbarContextDef';

export function SnackbarProvider({ children }: { children: ReactNode }) {
    const [message, setMessage] = useState('');
    const [severity, setSeverity] = useState<AlertColor>('error');
    const [open, setOpen] = useState(false);

    const showError = useCallback((msg: string) => {
        setMessage(msg);
        setSeverity('error');
        setOpen(true);
    }, []);

    const showSuccess = useCallback((msg: string) => {
        setMessage(msg);
        setSeverity('success');
        setOpen(true);
    }, []);

    const handleClose = useCallback(() => setOpen(false), []);

    const value = useMemo(() => ({ showError, showSuccess }), [showError, showSuccess]);

    return (
        <SnackbarContext.Provider value={value}>
            {children}
            <Snackbar open={open} autoHideDuration={5000} onClose={handleClose}>
                <Alert onClose={handleClose} severity={severity} sx={{ width: '100%' }}>
                    {message}
                </Alert>
            </Snackbar>
        </SnackbarContext.Provider>
    );
}
