import { Box, Typography, useTheme } from '@mui/material';

interface BrandLogoProps {
    size?: 'sm' | 'md';
}

function BrandLogo({ size = 'sm' }: BrandLogoProps) {
    const theme = useTheme();
    const iconSize = size === 'md' ? 36 : 28;
    const strokeColor = theme.palette.primary.main;
    const accentColor = theme.palette.secondary.main;

    return (
        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: size === 'md' ? 1.25 : 1 }}>
            <Box
                component="svg"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                sx={{
                    width: iconSize,
                    height: iconSize,
                    flexShrink: 0,
                }}
            >
                <rect x="4" y="3" width="16" height="18" rx="2.5" stroke={strokeColor} strokeWidth="2" />
                <circle cx="8" cy="8" r="1.4" stroke={strokeColor} strokeWidth="1.2" />
                <line x1="11.5" y1="8" x2="16.5" y2="8" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" />
                <circle cx="8" cy="12.5" r="1.6" stroke={accentColor} strokeWidth="1.3" />
                <circle cx="8" cy="12.5" r="0.8" fill={accentColor} />
                <line x1="11.5" y1="12.5" x2="16.5" y2="12.5" stroke={accentColor} strokeWidth="1.8" strokeLinecap="round" />
                <circle cx="8" cy="17" r="1.4" stroke={strokeColor} strokeWidth="1.2" />
                <line x1="11.5" y1="17" x2="16.5" y2="17" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" />
            </Box>
            <Typography
                component="span"
                sx={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontWeight: 700,
                    fontSize: size === 'md' ? '1.35rem' : '1.1rem',
                    letterSpacing: '-0.025em',
                    color: 'text.primary',
                    lineHeight: 1,
                }}
            >
                Survey App
            </Typography>
        </Box>
    );
}

export default BrandLogo;
