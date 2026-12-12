import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CssBaseline, ThemeProvider, type PaletteMode } from '@mui/material';
import { createAppTheme } from '../theme';
import { ThemeModeContext, type ThemePreference } from './themeModeContextDef';

const STORAGE_KEY = 'surveyapp-color-scheme';

function readStoredPreference(): ThemePreference {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw === 'light' || raw === 'dark') {
            return raw;
        }
    } catch {
        // Storage may be blocked in restricted contexts
    }
    return 'system';
}

function getSystemMode(): PaletteMode {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return 'light';
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyColorSchemeMeta(pref: ThemePreference) {
    if (typeof document === 'undefined') return;
    const content = pref === 'system' ? 'light dark' : pref;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (meta) {
        meta.content = content;
    }
    document.documentElement.style.colorScheme = content;
}

function persistPreference(pref: ThemePreference) {
    try {
        if (pref === 'system') {
            localStorage.removeItem(STORAGE_KEY);
        } else {
            localStorage.setItem(STORAGE_KEY, pref);
        }
    } catch {
        // Ignore storage write failure
    }
}

export function ThemeModeProvider({ children }: { children: ReactNode }) {
    const [preference, setPreferenceState] = useState<ThemePreference>(() => {
        const initial = readStoredPreference();
        applyColorSchemeMeta(initial);
        return initial;
    });
    const [systemMode, setSystemMode] = useState<PaletteMode>(() => getSystemMode());

    useEffect(() => {
        applyColorSchemeMeta(preference);
    }, [preference]);

    useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
        const mql = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = (event: MediaQueryListEvent) => {
            setSystemMode(event.matches ? 'dark' : 'light');
        };
        mql.addEventListener('change', onChange);
        return () => mql.removeEventListener('change', onChange);
    }, []);

    useEffect(() => {
        const onStorage = (event: StorageEvent) => {
            if (event.key === STORAGE_KEY) {
                setPreferenceState(
                    event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : 'system'
                );
            }
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    const mode: PaletteMode = preference === 'system' ? systemMode : preference;

    const setPreference = useCallback((pref: ThemePreference) => {
        persistPreference(pref);
        applyColorSchemeMeta(pref);
        setPreferenceState(pref);
    }, []);

    const toggleMode = useCallback(() => {
        const target: PaletteMode = mode === 'dark' ? 'light' : 'dark';
        const nextPref: ThemePreference = target === systemMode ? 'system' : target;
        persistPreference(nextPref);
        applyColorSchemeMeta(nextPref);
        setPreferenceState(nextPref);
    }, [mode, systemMode]);

    const theme = useMemo(() => createAppTheme(mode), [mode]);

    const contextValue = useMemo(
        () => ({
            mode,
            preference,
            systemMode,
            toggleMode,
            setPreference,
        }),
        [mode, preference, systemMode, toggleMode, setPreference]
    );

    return (
        <ThemeModeContext.Provider value={contextValue}>
            <ThemeProvider theme={theme}>
                <CssBaseline enableColorScheme />
                {children}
            </ThemeProvider>
        </ThemeModeContext.Provider>
    );
}
