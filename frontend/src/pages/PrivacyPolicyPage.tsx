import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Box, Container, Divider, IconButton, Link, Paper, Tooltip, Typography } from '@mui/material';
import { DarkModeOutlined, LightModeOutlined } from '@mui/icons-material';
import BackButton from '../components/BackButton';
import BrandLogo from '../components/BrandLogo';
import { useThemeMode } from '../context/useThemeMode';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function PrivacyPolicyPage() {
    useDocumentTitle('Gizlilik Politikası');
    const navigate = useNavigate();
    const { mode, toggleMode } = useThemeMode();

    const handleBack = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate('/');
        }
    };

    const themeLabel = mode === 'dark' ? 'Aydınlık moda geç' : 'Karanlık moda geç';

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: { xs: 3, sm: 5 } }}>
            <Container component="main" maxWidth="md">
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                    <BrandLogo size="sm" />
                    <Tooltip title={themeLabel}>
                        <IconButton
                            size="small"
                            onClick={toggleMode}
                            aria-label={themeLabel}
                            sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper' }}
                        >
                            {mode === 'dark' ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
                        </IconButton>
                    </Tooltip>
                </Box>

                <BackButton label="Geri Dön" onClick={handleBack} />

                <Paper sx={{ p: { xs: 3, sm: 5 }, borderRadius: 3 }}>
                    <Typography variant="h5" component="h1" sx={{ mb: 0.75 }}>
                        Gizlilik Politikası ve KVKK Aydınlatma Metni
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                        Son güncelleme: 12 Aralık 2026 (Sürüm: 2026-12-12)
                    </Typography>

                    <Divider sx={{ mb: 3.5 }} />

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, '& p': { lineHeight: 1.75 } }}>
                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                1. Veri Sorumlusu
                            </Typography>
                            <Typography variant="body2">
                                Survey App uygulaması Ersin Elmas tarafından bireysel olarak geliştirilmekte ve
                                işletilmektedir. 6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;)
                                kapsamında veri sorumlusu Ersin Elmas&apos;tır (iletişim:{' '}
                                <Link href="mailto:contact@ersinelmas.com" color="secondary" sx={{ fontWeight: 600 }}>
                                    contact@ersinelmas.com
                                </Link>
                                ).
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                2. İşlenen Veriler ve Anket İçerikleri
                            </Typography>
                            <Typography variant="body2">
                                Kayıt olduğunuzda e-posta adresiniz, şifrenizin geri döndürülemez (BCrypt) özeti ile
                                Kullanım Koşulları ve Gizlilik Politikası onay tarihiniz/sürümünüz kaydedilir. Oluşturduğunuz
                                anket/soru/cevap şablonları ve katıldığınız anketlere verdiğiniz cevaplar veritabanında
                                saklanır. Üyeliksiz herkese açık anketlerde kullanıcı hesabı yerine tarayıcıda oluşturulan
                                rastgele bir katılımcı belirteci (`respondentToken`) kullanılır. Açık uçlu sorulara
                                isim, T.C. kimlik numarası, şifre veya finansal bilgi gibi hassas veriler yazmamanızı
                                öneririz.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                3. Çerezler ve Yerel Depolama (localStorage)
                            </Typography>
                            <Typography variant="body2">
                                Uygulamada reklam, analitik veya pazarlama amaçlı hiçbir üçüncü taraf takip çerezi
                                kullanılmaz. Yalnızca hizmetin çalışması için zorunlu olan aşağıdaki teknik öğeler
                                kullanılır:
                            </Typography>
                            <Typography variant="body2" component="ul" sx={{ mt: 1, mb: 0, pl: 2.5, lineHeight: 1.75 }}>
                                <li>
                                    <strong>surveyapp_refresh_token (`HttpOnly; Secure; SameSite=Lax`):</strong> Oturumunuzu
                                    güvenli şekilde yenilemek için kullanılan zorunlu kimlik doğrulama çerezidir; JavaScript
                                    tarafından okunamaz.
                                </li>
                                <li>
                                    <strong>surveyapp-color-scheme:</strong> Aydınlık/karanlık tema tercihinizi hatırlamak için
                                    tarayıcı `localStorage` alanında saklanır.
                                </li>
                                <li>
                                    <strong>public-survey-token-*:</strong> Üyeliksiz herkese açık anketlerde aynı tarayıcıdan
                                    mükerrer gönderimi önlemek amacıyla tarayıcıda tutulan rastgele belirteçtir.
                                </li>
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                4. Verilerin İşlenme Amacı ve Güvenlik
                            </Typography>
                            <Typography variant="body2">
                                Verileriniz yalnızca kimlik doğrulaması ve oturum yönetimi, anket oluşturma/atama/yanıtlama
                                süreçlerinin yürütülmesi, anket sahibine rapor sunulması, kötüye kullanımın ve kaba kuvvet
                                (brute-force) saldırılarının önlenmesi amacıyla işlenir. Şifreler BCrypt, yenileme
                                belirteçleri SHA-256 özeti olarak tutulur; kullanıcı arama işlemi e-posta sızıntısını
                                önlemek için yalnızca tam e-posta eşleşmesiyle çalışır.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                5. Altyapı Sağlayıcıları ve Yurt Dışına Aktarım (KVKK m. 9)
                            </Typography>
                            <Typography variant="body2">
                                Verileriniz üçüncü taraflara satılmaz veya pazarlama amacıyla paylaşılmaz. Uygulamanın
                                çalışabilmesi için teknik altyapı sağlayıcısı olarak <strong>Oracle Cloud Infrastructure
                                (Almanya — Frankfurt / Avrupa Birliği veri merkezi)</strong> üzerinde barındırılan veritabanı
                                ve sunucu ile ağ güvenliği/HTTPS dağıtımı için <strong>Cloudflare</strong> servisleri
                                kullanılmaktadır; bu nedenle veriler yurt dışındaki teknik sunucularda barındırılır ve
                                iletilir. Sayfa yazı tipleri doğrudan uygulamanın kendi sunucusundan sunulmakta olup
                                haricî font CDN servislerine veri aktarımı yapılmaz.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                6. Saklama Süresi, Loglar ve Yedekler
                            </Typography>
                            <Typography variant="body2">
                                Hesabınız ve içerikleriniz, siz silene kadar saklanır. Hesabınızı sildiğinizde canlı
                                veritabanındaki kişisel kayıtlarınız derhâl kaldırılır; sistem bütünlüğü ve felaket
                                kurtarma amacıyla alınan şifreli veritabanı yedeklerindeki kopyalar ise en fazla{' '}
                                <strong>7 gün</strong> içinde otomatik olarak kalıcı şekilde silinir. Güvenlik ve hız
                                sınırlaması amacıyla IP adresi ve istek meta verileri geçici bellek/kısa süreli teknik
                                sunucu kayıtlarında tutulabilir.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                7. KVKK m. 11 Haklarınız ve Başvuru Yolları
                            </Typography>
                            <Typography variant="body2">
                                Giriş yaptıktan sonra{' '}
                                <Link component={RouterLink} to="/profile" color="secondary" sx={{ fontWeight: 600 }}>
                                    Profilim
                                </Link>{' '}
                                sayfasından verilerinizin JSON kopyasını doğrudan indirebilir, şifrenizi değiştirebilir
                                veya hesabınızı kalıcı olarak silebilirsiniz. Hesabınızı sildiğinizde sahip olduğunuz
                                anket, soru ve şablonlar silinir; başkalarının anketlerine verdiğiniz cevaplar ise anket
                                istatistik bütünlüğünü bozmamak adına hesabınızla bağlantısı koparılarak anonimleştirilir.
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 1.5 }}>
                                İzinsiz olarak sizin e-posta adresinizle hesap açıldığını düşünüyorsanız veya KVKK m. 11
                                kapsamındaki diğer talepleriniz (bilgi edinme, düzeltme, silme, itiraz) için{' '}
                                <Link href="mailto:contact@ersinelmas.com" color="secondary" sx={{ fontWeight: 600 }}>
                                    contact@ersinelmas.com
                                </Link>{' '}
                                adresine ulaşabilirsiniz. Başvurular en geç 30 gün içinde ücretsiz olarak yanıtlanır.
                                Ayrıca{' '}
                                <Link component={RouterLink} to="/terms" color="secondary" sx={{ fontWeight: 600 }}>
                                    Kullanım Koşulları
                                </Link>
                                &apos;na da göz atabilirsiniz.
                            </Typography>
                        </Box>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
}

export default PrivacyPolicyPage;
