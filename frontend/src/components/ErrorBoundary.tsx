import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Box, Button, Container, Paper, Typography } from '@mui/material';

interface ErrorBoundaryProps {
    children: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(): ErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Unhandled render error:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <Container maxWidth="sm" sx={{ py: 8 }}>
                    <Paper sx={{ p: 4, textAlign: 'center' }}>
                        <Typography variant="h5" component="h1" sx={{ mb: 1.5 }}>
                            Bir şeyler ters gitti
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                            Beklenmeyen bir arayüz hatası oluştu. Sayfayı yenileyerek tekrar deneyebilirsiniz.
                        </Typography>
                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5 }}>
                            <Button variant="contained" onClick={() => window.location.reload()}>
                                Sayfayı Yenile
                            </Button>
                            <Button variant="outlined" onClick={() => { window.location.href = '/'; }}>
                                Ana Sayfaya Git
                            </Button>
                        </Box>
                    </Paper>
                </Container>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
