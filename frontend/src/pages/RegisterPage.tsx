import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Box, Button, TextField, Typography, Alert, Paper, Divider } from '@mui/material';
import { useAuth } from '../context/useAuth';
import { extractErrorMessage } from '../api/errorHelper';
import { getSafeRedirectPath } from '../utils/redirect';

function RegisterPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const redirectParam = searchParams.get('redirect');
    const loginUrl = redirectParam ? `/login?redirect=${encodeURIComponent(redirectParam)}` : '/login';

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (submitting) return;
        setError('');
        setSubmitting(true);
        try {
            await register({ email, password });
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
                    Kayıt Ol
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
                        autoComplete="new-password"
                        fullWidth
                        margin="normal"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        helperText="En az 8 karakter olmalıdır."
                        slotProps={{ htmlInput: { minLength: 8, maxLength: 72 } }}
                        required
                    />
                    <Button type="submit" variant="contained" fullWidth disabled={submitting} sx={{ mt: 2 }}>
                        {submitting ? 'Kayıt Yapılıyor...' : 'Kayıt Ol'}
                    </Button>
                </form>
                <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
                    Zaten hesabınız var mı? <Link to={loginUrl}>Giriş Yap</Link>
                </Typography>
                <Typography variant="caption" sx={{ mt: 2, display: 'block', textAlign: 'center', color: 'text.secondary' }}>
                    <Link to="/privacy">Gizlilik Politikası</Link>
                </Typography>
            </Paper>
        </Box>
    );
}

export default RegisterPage;
