import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Box, Button, TextField, Typography, Alert, Paper, Divider } from '@mui/material';
import { useAuth } from '../context/useAuth';
import { extractErrorMessage } from '../api/errorHelper';
import { getSafeRedirectPath } from '../utils/redirect';

function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const redirectParam = searchParams.get('redirect');
    const registerUrl = redirectParam ? `/register?redirect=${encodeURIComponent(redirectParam)}` : '/register';

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (submitting) return;
        setError('');
        setSubmitting(true);
        try {
            await login({ email, password });
            navigate(getSafeRedirectPath(redirectParam, '/'));
        } catch (err) {
            setError(extractErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Box
            component="main"
            sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                minHeight: '100vh',
                px: 2,
            }}
        >
            <Paper elevation={3} sx={{ padding: 4, width: '100%', maxWidth: 350 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 1 }}>
                    <Box component="img" src="/favicon.svg" alt="Survey App logo" sx={{ width: 40, height: 40 }} />
                    <Typography variant="h5" component="span" sx={{ fontWeight: 600, color: 'primary.main' }}>
                        Survey App
                    </Typography>
                </Box>

                <Divider sx={{ mb: 3 }} />

                <Typography variant="h5" component="h1" sx={{ mb: 2, fontWeight: 500 }}>
                    Giriş Yap
                </Typography>
                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                <form onSubmit={handleSubmit}>
                    <TextField
                        label="Email"
                        type="email"
                        autoComplete="email"
                        fullWidth
                        margin="normal"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                    <TextField
                        label="Şifre"
                        type="password"
                        autoComplete="current-password"
                        fullWidth
                        margin="normal"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    <Button type="submit" variant="contained" fullWidth disabled={submitting} sx={{ mt: 2 }}>
                        {submitting ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
                    </Button>
                </form>
                <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
                    Hesabınız yok mu? <Link to={registerUrl}>Kayıt Ol</Link>
                </Typography>
                <Typography variant="caption" sx={{ mt: 2, display: 'block', textAlign: 'center', color: 'text.secondary' }}>
                    <Link to="/privacy">Gizlilik Politikası</Link>
                </Typography>
            </Paper>
        </Box>
    );
}

export default LoginPage;
