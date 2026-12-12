import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import BackButton from './BackButton';

interface PageHeaderProps {
    title: string;
    subtitle?: string;
    badge?: ReactNode;
    action?: ReactNode;
    backLabel?: string;
    onBack?: () => void;
}

function PageHeader({ title, subtitle, badge, action, backLabel, onBack }: PageHeaderProps) {
    return (
        <Box sx={{ mb: 3 }}>
            {onBack && <BackButton label={backLabel} onClick={onBack} />}
            <Box
                sx={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: { xs: 'flex-start', sm: 'center' },
                    justifyContent: 'space-between',
                    gap: 2,
                }}
            >
                <Box sx={{ minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                        <Typography variant="h5" component="h1" sx={{ overflowWrap: 'anywhere' }}>
                            {title}
                        </Typography>
                        {badge}
                    </Box>
                    {subtitle && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            {subtitle}
                        </Typography>
                    )}
                </Box>
                {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
            </Box>
        </Box>
    );
}

export default PageHeader;
