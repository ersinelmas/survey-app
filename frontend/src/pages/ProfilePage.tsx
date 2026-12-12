import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Alert, Avatar, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogContentText,
    DialogTitle, Divider, Paper, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import {
    DarkModeOutlined, DownloadOutlined, LightModeOutlined, SettingsBrightnessOutlined,
} from '@mui/icons-material';
import Layout from '../components/Layout';
import PageHeader from '../components/PageHeader';
import PasswordField from '../components/PasswordField';
import { useAuth } from '../context/useAuth';
import { useSnackbar } from '../context/useSnackbar';
import { useThemeMode } from '../context/useThemeMode';
import type { ThemePreference } from '../context/themeModeContextDef';
import { changePassword, deleteAccount, getDataExport } from '../api/authApi';
import { extractErrorMessage } from '../api/errorHelper';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function ProfilePage() {
    useDocumentTitle('Profilim');
    const { email, isAdmin, logout, updateAuthSession } = useAuth();
    const { showSuccess, showError } = useSnackbar();
    const { preference, systemMode, setPreference } = useThemeMode();
    const navigate = useNavigate();

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [savingPassword, setSavingPassword] = useState(false);

    const [exporting, setExporting] = useState(false);

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [deletePassword, setDeletePassword] = useState('');
    const [deleteError, setDeleteError] = useState('');
    const [deleting, setDeleting] = useState(false);

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (savingPassword) return;
        setPasswordError('');
        setSavingPassword(true);
        try {
            const updatedSession = await changePassword({ currentPassword, newPassword });
            updateAuthSession(updatedSession);
            setCurrentPassword('');
            setNewPassword('');
            showSuccess('Şifreniz güncellendi.');
        } catch (err) {
            setPasswordError(extractErrorMessage(err));
        } finally {
            setSavingPassword(false);
        }
    };

    const handleExportData = async () => {
        if (exporting) return;
        setExporting(true);
        try {
            const data = await getDataExport();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `verilerim-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            showSuccess('Verileriniz JSON dosyası olarak indirildi.');
        } catch (err) {
            showError(extractErrorMessage(err));
        } finally {
            setExporting(false);
        }
    };

    const openDeleteDialog = () => {
        setDeletePassword('');
        setDeleteError('');
        setDeleteDialogOpen(true);
    };

    const handleDeleteAccount = async () => {
        if (deleting) return;
        setDeleteError('');
        setDeleting(true);
        try {
            await deleteAccount({ password: deletePassword });
            logout();
            navigate('/login');
            showSuccess('Hesabınız silindi.');
        } catch (err) {
            setDeleteError(extractErrorMessage(err));
        } finally {
            setDeleting(false);
        }
    };

    const avatarLetter = email ? email.charAt(0).toUpperCase() : '?';

    return (
        <Layout>
            <Box sx={{ maxWidth: 560, mx: 'auto' }}>
                <PageHeader title="Profil ve Hesap Ayarları" backLabel="Panele Dön" onBack={() => navigate('/dashboard')} />

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <Paper sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                        <Avatar
                            sx={{
                                width: 52,
                                height: 52,
                                bgcolor: 'secondary.main',
                                color: 'secondary.contrastText',
                                fontSize: 20,
                                fontWeight: 700,
                            }}
                        >
                            {avatarLetter}
                        </Avatar>
                        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                                {email}
                            </Typography>
                            <Chip
                                label={isAdmin ? 'Yönetici Hesabı' : 'Standart Hesap'}
                                size="small"
                                color={isAdmin ? 'secondary' : 'default'}
                                variant="outlined"
                                sx={{ mt: 0.5 }}
                            />
                        </Box>
                    </Paper>

                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" component="h2" sx={{ mb: 0.5 }}>
                            Görünüm
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            Renk temasını seçin. Sistem seçeneği cihaz ayarınızı takip eder (şu an{' '}
                            {systemMode === 'dark' ? 'Karanlık' : 'Aydınlık'}).
                        </Typography>
                        <ToggleButtonGroup
                            exclusive
                            fullWidth
                            size="small"
                            value={preference}
                            aria-label="Tema tercihi"
                            onChange={(_, val: ThemePreference | null) => {
                                if (val) setPreference(val);
                            }}
                        >
                            <ToggleButton value="system" sx={{ gap: 0.75, textTransform: 'none' }}>
                                <SettingsBrightnessOutlined fontSize="small" />
                                Sistem
                            </ToggleButton>
                            <ToggleButton value="light" sx={{ gap: 0.75, textTransform: 'none' }}>
                                <LightModeOutlined fontSize="small" />
                                Aydınlık
                            </ToggleButton>
                            <ToggleButton value="dark" sx={{ gap: 0.75, textTransform: 'none' }}>
                                <DarkModeOutlined fontSize="small" />
                                Karanlık
                            </ToggleButton>
                        </ToggleButtonGroup>
                    </Paper>

                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" component="h2" sx={{ mb: 1.5 }}>
                            Şifre Değiştir
                        </Typography>
                        {passwordError && <Alert severity="error" sx={{ mb: 2 }}>{passwordError}</Alert>}
                        <form onSubmit={handleChangePassword}>
                            <PasswordField
                                label="Mevcut Şifre"
                                autoComplete="current-password"
                                fullWidth
                                margin="normal"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                required
                            />
                            <PasswordField
                                label="Yeni Şifre"
                                autoComplete="new-password"
                                fullWidth
                                margin="normal"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                helperText="En az 8 karakter olmalıdır."
                                slotProps={{ htmlInput: { minLength: 8, maxLength: 72 } }}
                                required
                            />
                            <Button type="submit" variant="contained" disabled={savingPassword} sx={{ mt: 2 }}>
                                {savingPassword ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
                            </Button>
                        </form>
                    </Paper>

                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" component="h2" sx={{ mb: 0.75 }}>
                            Verilerimi İndir
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            Hesap bilgilerinizi, sahip olduğunuz anket/soru/cevap şablonlarını ve başkalarının
                            anketlerine verdiğiniz cevapları JSON dosyası olarak indirebilirsiniz.
                        </Typography>
                        <Button
                            variant="outlined"
                            startIcon={<DownloadOutlined />}
                            onClick={handleExportData}
                            disabled={exporting}
                        >
                            {exporting ? 'Hazırlanıyor...' : 'Verilerimi İndir (JSON)'}
                        </Button>
                    </Paper>

                    <Paper sx={{ p: 3, borderColor: 'error.main' }}>
                        <Typography variant="h6" component="h2" color="error" sx={{ mb: 0.75 }}>
                            Hesabı Sil
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            Hesabınızı sildiğinizde size ait tüm anketler, sorular ve cevap şablonları kalıcı olarak silinir.
                            Anketlerinize başka kullanıcıların verdiği cevaplar ve tamamlama kayıtları da bu anketlerle birlikte silinir.
                            Bu işlem geri alınamaz.
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        <Button variant="outlined" color="error" onClick={openDeleteDialog}>
                            Hesabımı Sil
                        </Button>
                    </Paper>
                </Box>
            </Box>

            <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} fullWidth maxWidth="xs">
                <DialogTitle>Hesabını silmek istediğine emin misin?</DialogTitle>
                <DialogContent>
                    <DialogContentText sx={{ mb: 2 }}>
                        Bu işlem geri alınamaz. Onaylamak için şifreni gir.
                    </DialogContentText>
                    {deleteError && <Alert severity="error" sx={{ mb: 2 }}>{deleteError}</Alert>}
                    <PasswordField
                        label="Şifre"
                        autoComplete="current-password"
                        fullWidth
                        autoFocus
                        value={deletePassword}
                        onChange={(e) => setDeletePassword(e.target.value)}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
                        Vazgeç
                    </Button>
                    <Button
                        color="error"
                        variant="contained"
                        disabled={deleting || !deletePassword}
                        onClick={handleDeleteAccount}
                    >
                        {deleting ? 'Siliniyor...' : 'Hesabımı Kalıcı Olarak Sil'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Layout>
    );
}

export default ProfilePage;
