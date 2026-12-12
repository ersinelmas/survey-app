import { useContext } from 'react';
import { SnackbarContext, type SnackbarContextType } from './snackbarContextDef';

export function useSnackbar(): SnackbarContextType {
    const context = useContext(SnackbarContext);
    if (!context) {
        throw new Error('useSnackbar must be used within SnackbarProvider');
    }
    return context;
}
