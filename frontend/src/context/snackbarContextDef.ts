import { createContext } from 'react';

export interface SnackbarContextType {
    showError: (message: string) => void;
    showSuccess: (message: string) => void;
}

export const SnackbarContext = createContext<SnackbarContextType | undefined>(undefined);
