import { useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, Link, TextField, Typography } from '@mui/material';
import AuthShell from '../components/AuthShell';
import PasswordField from '../components/PasswordField';
import { useAuth } from '../context/useAuth';
import { extractErrorMessage } from '../api/errorHelper';
import { getSafeRedirectPath } from '../utils/redirect';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function LoginPage() {
    useDocumentTitle('Giriş Yap');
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
        <AuthShell
            title="Tekrar hoş geldiniz"
            subtitle="Anketlerinizi yönetmek veya doldurmak için giriş yapın."
            footer={
                <Typography variant="body2" color="text.secondary">
                    Hesabınız yok mu?{' '}
                    <Link component={RouterLink} to={registerUrl} color="secondary" underline="hover" sx={{ fontWeight: 600 }}>
                        Kayıt Ol
                    </Link>
                </Typography>
            }
        >
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <form onSubmit={handleSubmit}>
                <TextField
                    label="E-posta adresi"
                    type="email"
                    autoComplete="email"
                    fullWidth
                    margin="normal"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
                <PasswordField
                    label="Şifre"
                    autoComplete="current-password"
                    fullWidth
                    margin="normal"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
                <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting} sx={{ mt: 2.5 }}>
                    {submitting ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
                </Button>
            </form>
        </AuthShell>
    );
}

export default LoginPage;
