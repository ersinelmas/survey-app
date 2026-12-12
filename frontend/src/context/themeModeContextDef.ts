import { createContext } from 'react';
import type { PaletteMode } from '@mui/material/styles';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface ThemeModeContextValue {
    mode: PaletteMode;
    preference: ThemePreference;
    systemMode: PaletteMode;
    toggleMode: () => void;
    setPreference: (pref: ThemePreference) => void;
}

export const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);
