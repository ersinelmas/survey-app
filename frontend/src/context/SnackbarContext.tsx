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
            <Snackbar
                open={open}
                autoHideDuration={4500}
                onClose={handleClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            >
                <Alert onClose={handleClose} severity={severity} variant="filled" sx={{ width: '100%', boxShadow: 3 }}>
                    {message}
                </Alert>
            </Snackbar>
        </SnackbarContext.Provider>
    );
}
