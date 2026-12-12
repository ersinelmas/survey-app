import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import { ThemeModeProvider } from './context/ThemeModeContext.tsx';

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <ThemeModeProvider>
            <ErrorBoundary>
                <App />
            </ErrorBoundary>
        </ThemeModeProvider>
    </StrictMode>
);
