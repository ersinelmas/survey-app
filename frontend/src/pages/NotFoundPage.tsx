import { Box, Button, Container, Paper, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import { fontFamilyMono } from '../theme';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function NotFoundPage() {
    useDocumentTitle('Sayfa Bulunamadı');

    return (
        <Box
            component="main"
            sx={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                px: 2,
                bgcolor: 'background.default',
            }}
        >
            <Container maxWidth="sm">
                <Paper sx={{ p: { xs: 4, sm: 5 }, textAlign: 'center', borderRadius: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
                        <BrandLogo size="sm" />
                    </Box>
                    <Typography
                        sx={{
                            fontFamily: fontFamilyMono,
                            fontSize: '3.5rem',
                            fontWeight: 600,
                            lineHeight: 1,
                            color: 'secondary.main',
                            mb: 1.5,
                        }}
                    >
                        404
                    </Typography>
                    <Typography variant="h5" component="h1" sx={{ mb: 1 }}>
                        Sayfa Bulunamadı
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 3.5 }}>
                        Aradığınız sayfa taşınmış, silinmiş veya hiç var olmamış olabilir.
                    </Typography>
                    <Button variant="contained" size="large" component={RouterLink} to="/dashboard">
                        Ana Sayfaya Dön
                    </Button>
                </Paper>
            </Container>
        </Box>
    );
}

export default NotFoundPage;
