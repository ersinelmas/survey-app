import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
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
