import { Button, Container, Paper, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

function NotFoundPage() {
    return (
        <Container maxWidth="sm" sx={{ py: 8 }}>
            <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="h4" component="h1" sx={{ mb: 1, fontWeight: 700 }}>
                    404
                </Typography>
                <Typography variant="h6" sx={{ mb: 1.5 }}>
                    Sayfa Bulunamadı
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Aradığınız sayfa taşınmış veya mevcut olmayabilir.
                </Typography>
                <Button variant="contained" component={RouterLink} to="/dashboard">
                    Ana Sayfaya Dön
                </Button>
            </Paper>
        </Container>
    );
}

export default NotFoundPage;
