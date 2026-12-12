import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Divider, IconButton, Link, Paper, Tooltip, Typography, alpha, useTheme } from '@mui/material';
import { DarkModeOutlined, LightModeOutlined } from '@mui/icons-material';
import BrandLogo from './BrandLogo';
import { useThemeMode } from '../context/useThemeMode';

interface AuthShellProps {
    title: string;
    subtitle?: string;
    children: ReactNode;
    footer: ReactNode;
}

function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
    const theme = useTheme();
    const { mode, toggleMode } = useThemeMode();
    const dotColor = alpha(theme.palette.text.primary, mode === 'dark' ? 0.08 : 0.07);

    return (
        <Box
            component="main"
            sx={{
                position: 'relative',
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                px: 2,
                py: 5,
                backgroundImage: `radial-gradient(${dotColor} 1px, transparent 1px)`,
                backgroundSize: '22px 22px',
            }}
        >
            <Box sx={{ position: 'absolute', top: 16, right: 16 }}>
                <Tooltip title={mode === 'dark' ? 'Aydınlık moda geç' : 'Karanlık moda geç'}>
                    <IconButton
                        onClick={toggleMode}
                        aria-label={mode === 'dark' ? 'Aydınlık moda geç' : 'Karanlık moda geç'}
                        sx={{
                            bgcolor: 'background.paper',
                            border: '1px solid',
                            borderColor: 'divider',
                        }}
                    >
                        {mode === 'dark' ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
                    </IconButton>
                </Tooltip>
            </Box>

            <Paper
                sx={{
                    p: { xs: 3, sm: 4 },
                    width: '100%',
                    maxWidth: 440,
                    borderRadius: 3,
                    boxShadow: mode === 'dark'
                        ? '0 20px 50px rgba(0, 0, 0, 0.4)'
                        : '0 16px 40px rgba(22, 32, 51, 0.06)',
                }}
            >
                <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2.5 }}>
                    <BrandLogo size="md" />
                </Box>

                <Divider sx={{ mb: 3 }} />

                <Typography variant="h5" component="h1" sx={{ mb: subtitle ? 0.5 : 2 }}>
                    {title}
                </Typography>
                {subtitle && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                        {subtitle}
                    </Typography>
                )}

                {children}

                <Box sx={{ mt: 3, textAlign: 'center' }}>
                    {footer}
                    <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                        <Typography variant="caption" color="text.secondary">
                            <Link component={RouterLink} to="/terms" color="inherit" underline="hover">
                                Kullanım Koşulları
                            </Link>
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            ·
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            <Link component={RouterLink} to="/privacy" color="inherit" underline="hover">
                                Gizlilik Politikası
                            </Link>
                        </Typography>
                    </Box>
                </Box>
            </Paper>
        </Box>
    );
}

export default AuthShell;
