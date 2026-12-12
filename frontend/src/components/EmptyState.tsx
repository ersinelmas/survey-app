import type { ReactNode } from 'react';
import { alpha, Box, Button, Typography, useTheme } from '@mui/material';
import { InboxOutlined } from '@mui/icons-material';

interface EmptyStateProps {
    message?: string;
    title?: string;
    description?: string;
    icon?: ReactNode;
    actionLabel?: string;
    onAction?: () => void;
}

function EmptyState({ message, title, description, icon, actionLabel, onAction }: EmptyStateProps) {
    const theme = useTheme();
    const displayDescription = description ?? message;

    return (
        <Box
            sx={{
                border: '1px dashed',
                borderColor: 'divider',
                borderRadius: 2.5,
                p: { xs: 4, sm: 5 },
                textAlign: 'center',
                bgcolor: alpha(theme.palette.background.paper, 0.6),
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
            }}
        >
            <Box
                sx={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: alpha(theme.palette.secondary.main, 0.1),
                    color: 'secondary.main',
                    mb: 2,
                }}
            >
                {icon ?? <InboxOutlined />}
            </Box>
            {title && (
                <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                    {title}
                </Typography>
            )}
            {displayDescription && (
                <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
                    {displayDescription}
                </Typography>
            )}
            {actionLabel && onAction && (
                <Button variant="contained" onClick={onAction} sx={{ mt: 2.5 }}>
                    {actionLabel}
                </Button>
            )}
        </Box>
    );
}

export default EmptyState;
