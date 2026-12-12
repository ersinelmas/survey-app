import { alpha, Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, useTheme } from '@mui/material';
import { WarningAmberRounded } from '@mui/icons-material';

interface ConfirmDialogProps {
    open: boolean;
    title?: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    loading?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

function ConfirmDialog({
    open,
    title = 'Onay',
    message,
    confirmLabel = 'Sil',
    cancelLabel = 'İptal',
    loading = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const theme = useTheme();

    return (
        <Dialog open={open} onClose={onCancel} fullWidth maxWidth="xs">
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box
                    sx={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: alpha(theme.palette.error.main, 0.12),
                        color: 'error.main',
                        flexShrink: 0,
                    }}
                >
                    <WarningAmberRounded fontSize="small" />
                </Box>
                <span>{title}</span>
            </DialogTitle>
            <DialogContent>
                <DialogContentText>{message}</DialogContentText>
            </DialogContent>
            <DialogActions>
                <Button onClick={onCancel} disabled={loading}>
                    {cancelLabel}
                </Button>
                <Button color="error" variant="contained" onClick={onConfirm} disabled={loading}>
                    {loading ? 'Siliniyor...' : confirmLabel}
                </Button>
            </DialogActions>
        </Dialog>
    );
}

export default ConfirmDialog;
