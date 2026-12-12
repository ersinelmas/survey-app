import { alpha, createTheme, type PaletteMode, type Theme } from '@mui/material/styles';

export const fontFamilyMono = "'IBM Plex Mono', 'Consolas', monospace";

export function createAppTheme(mode: PaletteMode): Theme {
    const isDark = mode === 'dark';

    const primary = isDark
        ? { main: '#7EA8F8', light: '#A5C4FA', dark: '#5486E8', contrastText: '#0B1220' }
        : { main: '#22314F', light: '#3B507A', dark: '#172238', contrastText: '#FFFFFF' };

    const secondary = isDark
        ? { main: '#2DD4BF', light: '#5EEAD4', dark: '#14B8A6', contrastText: '#07221E' }
        : { main: '#0F7A6C', light: '#169C8B', dark: '#0A5A50', contrastText: '#FFFFFF' };

    const background = isDark
        ? { default: '#0E141F', paper: '#151D2C' }
        : { default: '#F6F7F9', paper: '#FFFFFF' };

    const text = isDark
        ? { primary: '#EDF2F8', secondary: '#9AA8BF' }
        : { primary: '#162033', secondary: '#54627A' };

    const divider = isDark ? '#263247' : '#E2E7EE';
    const tableHeaderBg = isDark ? '#1A2436' : '#F0F3F7';
    const tableRowHoverBg = isDark ? '#1B2639' : '#F7F9FC';
    const appBarBg = isDark ? 'rgba(14, 20, 31, 0.86)' : 'rgba(255, 255, 255, 0.88)';
    const focusRingColor = isDark ? '#5EEAD4' : '#0F7A6C';
    const scrollbarThumb = isDark ? '#40506D' : '#B7C2D1';
    const scrollbarTrack = isDark ? '#0E141F' : '#EFF2F6';

    return createTheme({
        palette: {
            mode,
            primary,
            secondary,
            background,
            text,
            divider,
            success: { main: isDark ? '#2DD4BF' : '#0F7A6C' },
            warning: { main: isDark ? '#FBBF24' : '#B45309' },
            error: { main: isDark ? '#F87171' : '#C81E1E' },
            info: { main: isDark ? '#60A5FA' : '#1D4ED8' },
        },
        shape: {
            borderRadius: 10,
        },
        typography: {
            fontFamily: "'Inter', 'Roboto', sans-serif",
            body1: { lineHeight: 1.6 },
            body2: { lineHeight: 1.6 },
            h1: { fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, letterSpacing: '-0.025em' },
            h2: { fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, letterSpacing: '-0.025em' },
            h3: { fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, letterSpacing: '-0.02em' },
            h4: { fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, letterSpacing: '-0.02em' },
            h5: { fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, letterSpacing: '-0.02em' },
            h6: { fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, letterSpacing: '-0.015em' },
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    ':root': {
                        scrollbarColor: `${scrollbarThumb} ${scrollbarTrack}`,
                    },
                    '@media (prefers-reduced-motion: no-preference)': {
                        html: {
                            scrollBehavior: 'smooth',
                        },
                    },
                    body: {
                        backgroundColor: background.default,
                        color: text.primary,
                    },
                    '::selection': {
                        backgroundColor: alpha(secondary.main, isDark ? 0.3 : 0.2),
                    },
                    ':where(a, button, input, textarea, select, [tabindex]):focus-visible': {
                        outline: `2px solid ${focusRingColor}`,
                        outlineOffset: '2px',
                    },
                },
            },
            MuiAppBar: {
                styleOverrides: {
                    root: {
                        backgroundColor: appBarBg,
                        backdropFilter: 'blur(12px)',
                        color: text.primary,
                        boxShadow: 'none',
                        border: 'none',
                        borderBottom: `1px solid ${divider}`,
                    },
                },
            },
            MuiPaper: {
                defaultProps: {
                    elevation: 0,
                },
                styleOverrides: {
                    root: {
                        backgroundImage: 'none',
                        border: `1px solid ${divider}`,
                    },
                },
            },
            MuiCard: {
                defaultProps: {
                    elevation: 0,
                },
                styleOverrides: {
                    root: {
                        backgroundImage: 'none',
                        border: `1px solid ${divider}`,
                        transition: 'border-color 0.16s ease, background-color 0.16s ease',
                    },
                },
            },
            MuiButton: {
                defaultProps: {
                    disableElevation: true,
                },
                styleOverrides: {
                    root: {
                        textTransform: 'none',
                        fontWeight: 600,
                        borderRadius: 8,
                    },
                },
            },
            MuiDialog: {
                defaultProps: {
                    slotProps: {
                        paper: {
                            sx: {
                                borderRadius: '12px',
                            },
                        },
                    },
                },
            },
            MuiDialogTitle: {
                styleOverrides: {
                    root: {
                        fontFamily: "'Space Grotesk', sans-serif",
                        fontWeight: 600,
                        padding: '20px 24px 12px',
                    },
                },
            },
            MuiDialogContent: {
                styleOverrides: {
                    root: {
                        padding: '12px 24px 16px',
                    },
                },
            },
            MuiDialogActions: {
                styleOverrides: {
                    root: {
                        padding: '12px 24px 20px',
                    },
                },
            },
            MuiTableHead: {
                styleOverrides: {
                    root: {
                        backgroundColor: tableHeaderBg,
                        '& .MuiTableCell-root': {
                            fontFamily: "'Space Grotesk', sans-serif",
                            fontWeight: 600,
                            fontSize: '0.75rem',
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase',
                            color: text.secondary,
                            borderBottomColor: divider,
                        },
                    },
                },
            },
            MuiTableBody: {
                styleOverrides: {
                    root: {
                        '& .MuiTableRow-root:hover': {
                            backgroundColor: tableRowHoverBg,
                        },
                        '& .MuiTableRow-root:last-of-type .MuiTableCell-root': {
                            borderBottom: 'none',
                        },
                    },
                },
            },
            MuiChip: {
                styleOverrides: {
                    root: {
                        fontWeight: 500,
                        borderRadius: 6,
                    },
                },
            },
            MuiOutlinedInput: {
                styleOverrides: {
                    root: {
                        borderRadius: 8,
                    },
                },
            },
            MuiTooltip: {
                defaultProps: {
                    arrow: true,
                },
            },
            MuiAlert: {
                styleOverrides: {
                    root: {
                        borderRadius: 8,
                    },
                },
            },
        },
    });
}

const defaultTheme = createAppTheme('light');

export default defaultTheme;
