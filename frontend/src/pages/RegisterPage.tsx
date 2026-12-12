import { useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import {
    Alert, Box, Button, Checkbox, FormControlLabel, LinearProgress, Link, TextField, Typography,
} from '@mui/material';
import { CheckCircleOutlined, RadioButtonUnchecked } from '@mui/icons-material';
import AuthShell from '../components/AuthShell';
import PasswordField from '../components/PasswordField';
import { useAuth } from '../context/useAuth';
import { extractErrorMessage } from '../api/errorHelper';
import { getSafeRedirectPath } from '../utils/redirect';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function RegisterPage() {
    useDocumentTitle('Kayıt Ol');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [acceptLegalTerms, setAcceptLegalTerms] = useState(false);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const redirectParam = searchParams.get('redirect');
    const loginUrl = redirectParam ? `/login?redirect=${encodeURIComponent(redirectParam)}` : '/login';

    const hasMinLength = password.length >= 8;
    const strengthPercent = Math.min(100, Math.round((password.length / 12) * 100));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (submitting) return;
        if (!acceptLegalTerms) {
            setError('Devam etmek için Kullanım Koşulları ve Gizlilik Politikası\'nı kabul etmelisiniz.');
            return;
        }
        setError('');
        setSubmitting(true);
        try {
            await register({ email, password, acceptLegalTerms });
            navigate(getSafeRedirectPath(redirectParam, '/'));
        } catch (err) {
            setError(extractErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AuthShell
            title="Hesap Oluştur"
            subtitle="Ücretsiz hesabınızla dakikalar içinde anket yayınlayın."
            footer={
                <Typography variant="body2" color="text.secondary">
                    Zaten hesabınız var mı?{' '}
                    <Link component={RouterLink} to={loginUrl} color="secondary" underline="hover" sx={{ fontWeight: 600 }}>
                        Giriş Yap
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
                    autoComplete="new-password"
                    fullWidth
                    margin="normal"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    slotProps={{ htmlInput: { minLength: 8, maxLength: 72 } }}
                    required
                />
                {password.length > 0 ? (
                    <Box sx={{ mt: 1 }}>
                        <LinearProgress
                            variant="determinate"
                            value={strengthPercent}
                            color={hasMinLength ? 'secondary' : 'warning'}
                            sx={{ height: 4, borderRadius: 2, mb: 0.75 }}
                        />
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, color: hasMinLength ? 'secondary.main' : 'text.secondary' }}>
                            {hasMinLength ? <CheckCircleOutlined sx={{ fontSize: 15 }} /> : <RadioButtonUnchecked sx={{ fontSize: 15 }} />}
                            <Typography variant="caption">En az 8 karakter ({password.length} / 72)</Typography>
                        </Box>
                    </Box>
                ) : (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                        En az 8 karakter olmalıdır.
                    </Typography>
                )}

                <FormControlLabel
                    sx={{ mt: 2, alignItems: 'flex-start', '& .MuiCheckbox-root': { pt: 0.25 } }}
                    control={
                        <Checkbox
                            size="small"
                            color="secondary"
                            checked={acceptLegalTerms}
                            onChange={(e) => setAcceptLegalTerms(e.target.checked)}
                            required
                        />
                    }
                    label={
                        <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.5, display: 'block' }}>
                            18 yaşından büyük olduğumu beyan eder,{' '}
                            <Link component={RouterLink} to="/terms" color="secondary" sx={{ fontWeight: 600 }}>
                                Kullanım Koşulları
                            </Link>
                            &apos;nı ve{' '}
                            <Link component={RouterLink} to="/privacy" color="secondary" sx={{ fontWeight: 600 }}>
                                Gizlilik Politikası
                            </Link>
                            &apos;nı okuduğumu ve kabul ettiğimi onaylarım.
                        </Typography>
                    }
                />

                <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting} sx={{ mt: 2.5 }}>
                    {submitting ? 'Kayıt Yapılıyor...' : 'Kayıt Ol'}
                </Button>
            </form>
        </AuthShell>
    );
}

export default RegisterPage;
