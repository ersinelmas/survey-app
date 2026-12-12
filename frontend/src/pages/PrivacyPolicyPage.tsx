import { useNavigate } from 'react-router-dom';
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
                        Gizlilik Politikası ve Aydınlatma Metni
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                        Son güncelleme: 11 Eylül 2026
                    </Typography>

                    <Divider sx={{ mb: 3.5 }} />

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, '& p': { lineHeight: 1.75 } }}>
                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                1. Veri Sorumlusu
                            </Typography>
                            <Typography variant="body2">
                                Bu uygulama Ersin Elmas tarafından geliştirilmiş ve işletilmektedir. 6698 sayılı Kişisel
                                Verilerin Korunması Kanunu (&quot;KVKK&quot;) kapsamında veri sorumlusu Ersin Elmas&apos;tır.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                2. Toplanan Kişisel Veriler
                            </Typography>
                            <Typography variant="body2">
                                Hesap oluşturduğunuzda email adresiniz ve şifrenizin geri döndürülemez şekilde
                                şifrelenmiş (hash&apos;lenmiş) hâli saklanır; şifrenizin okunabilir hâli hiçbir yerde
                                tutulmaz. Ayrıca size atanan anketlere verdiğiniz cevaplar, hesabınızla ilişkilendirilmiş
                                şekilde saklanır. Bazı anket soruları serbest metin şeklinde açık uçlu cevap
                                isteyebilir; bu tür sorulara yazacağınız cevapların içeriği tamamen size bağlıdır — bu
                                alanlara isim, iletişim bilgisi gibi ek kişisel veriler yazmamanızı öneririz.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                3. Verilerin İşlenme Amacı
                            </Typography>
                            <Typography variant="body2">
                                Toplanan veriler yalnızca hesabınızın oluşturulması ve kimlik doğrulaması, size
                                atanan anketlerin sunulması, verdiğiniz cevapların kaydedilmesi ve anket sonuçlarının
                                anket sahibine raporlanması amacıyla işlenir.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                4. Saklama ve Güvenlik
                            </Typography>
                            <Typography variant="body2">
                                Şifreniz endüstri standardı bir algoritma (BCrypt) ile şifrelenerek saklanır. Oturum
                                açma denemeleri hız sınırlamasıyla korunur ve art arda başarısız denemelerde hesabınız
                                geçici olarak kilitlenir. Veriler Oracle Cloud altyapısında barındırılan sunucularda
                                saklanır ve trafiğiniz Cloudflare üzerinden şifreli (HTTPS) bağlantıyla iletilir.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                5. Üçüncü Taraflarla Paylaşım
                            </Typography>
                            <Typography variant="body2">
                                Kişisel verileriniz üçüncü taraflarla pazarlama amacıyla paylaşılmaz veya satılmaz.
                                Uygulama, altyapı hizmeti olarak Cloudflare (DNS, HTTPS, ağ koruması) ve Oracle Cloud
                                (sunucu barındırma) kullanır; sayfa yazı tiplerinin yüklenmesi için Google Fonts
                                servisine bağlanılır. Bu servisler yalnızca teknik altyapı sağlayıcısı olarak
                                kullanılır, herhangi bir reklam/analitik takip aracı kullanılmamaktadır.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                6. Haklarınız
                            </Typography>
                            <Typography variant="body2">
                                KVKK&apos;nın 11. maddesi kapsamında; verilerinizin işlenip işlenmediğini öğrenme,
                                işlenmişse buna ilişkin bilgi talep etme, işlenme amacını öğrenme, yurt içinde veya
                                yurt dışında aktarıldığı üçüncü kişileri bilme, eksik/yanlış işlenmişse düzeltilmesini
                                isteme ve verilerinizin silinmesini/yok edilmesini talep etme haklarına sahipsiniz.
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 1.5 }}>
                                Şifrenizi değiştirme ve hesabınızı silme işlemlerini &quot;Profilim&quot; sayfası üzerinden,
                                email ile talepte bulunmanıza gerek kalmadan doğrudan kendiniz gerçekleştirebilirsiniz.
                                Hesabınızı sildiğinizde; sahibi olduğunuz anketler, sorular ve cevap şablonları
                                kalıcı olarak silinir (bu anketlere başka kullanıcıların verdiği cevaplar da bu
                                silme işlemiyle birlikte kaldırılır). Başka bir kullanıcının anketine sizin verdiğiniz
                                cevaplar ise anketin bütünlüğünü korumak amacıyla silinmez; bunun yerine hesabınızla
                                olan bağlantısı koparılarak sizinle ilişkilendirilemez hâle getirilir (anonimleştirilir).
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 1.5 }}>
                                Hakkınızda işlenen verilerin bir kopyasını &quot;Profilim&quot; sayfasındaki &quot;Verilerimi İndir&quot;
                                butonuyla JSON formatında indirebilirsiniz. Bunun dışındaki taleplerinizi (düzeltme,
                                itiraz vb.) aşağıdaki iletişim adresi üzerinden bize iletebilirsiniz.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                7. İletişim
                            </Typography>
                            <Typography variant="body2">
                                Sorularınız veya haklarınıza ilişkin talepleriniz için{' '}
                                <Link href="mailto:contact@ersinelmas.com" color="secondary" sx={{ fontWeight: 600 }}>
                                    contact@ersinelmas.com
                                </Link>{' '}
                                adresinden bize ulaşabilirsiniz.
                            </Typography>
                        </Box>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
}

export default PrivacyPolicyPage;
