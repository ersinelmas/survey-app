import { Card, CardContent, Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';

interface ResponsiveListCardField {
    label: string;
    value: ReactNode;
}

interface ResponsiveListCardProps {
    title: ReactNode;
    badge?: ReactNode;
    fields?: ResponsiveListCardField[];
    actions?: ReactNode;
}

function ResponsiveListCard({ title, badge, fields, actions }: ResponsiveListCardProps) {
    return (
        <Card sx={{ mb: 1.5, '&:hover': { borderColor: 'primary.light' } }}>
            <CardContent sx={{ '&:last-child': { pb: 2 } }}>
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 1,
                        mb: fields?.length ? 1.25 : 0,
                    }}
                >
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                        {title}
                    </Typography>
                    {badge && <Box sx={{ flexShrink: 0 }}>{badge}</Box>}
                </Box>
                {fields?.map((field, index) => (
                    <Box
                        key={index}
                        sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: 2,
                            py: 0.75,
                            borderTop: '1px solid',
                            borderColor: 'divider',
                        }}
                    >
                        <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0, pt: 0.25, fontWeight: 500 }}>
                            {field.label}
                        </Typography>
                        <Box sx={{ textAlign: 'right', minWidth: 0 }}>{field.value}</Box>
                    </Box>
                ))}
                {actions && (
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5, mt: 1, borderTop: '1px solid', borderColor: 'divider', pt: 1 }}>
                        {actions}
                    </Box>
                )}
            </CardContent>
        </Card>
    );
}

export default ResponsiveListCard;
