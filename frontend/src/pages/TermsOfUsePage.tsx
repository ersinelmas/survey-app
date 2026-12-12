import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Box, Container, Divider, IconButton, Link, Paper, Tooltip, Typography } from '@mui/material';
import { DarkModeOutlined, LightModeOutlined } from '@mui/icons-material';
import BackButton from '../components/BackButton';
import BrandLogo from '../components/BrandLogo';
import { useThemeMode } from '../context/useThemeMode';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function TermsOfUsePage() {
    useDocumentTitle('Kullanım Koşulları');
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
                        Kullanım Koşulları
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                        Son güncelleme: 12 Aralık 2026 (Sürüm: 2026-12-12)
                    </Typography>

                    <Divider sx={{ mb: 3.5 }} />

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, '& p': { lineHeight: 1.75 } }}>
                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                1. Hizmetin Niteliği ve &quot;Olduğu Gibi&quot; (AS-IS) Sunumu
                            </Typography>
                            <Typography variant="body2">
                                Survey App, Ersin Elmas tarafından geliştirilen ve ücretsiz olarak kullanıma sunulan
                                bireysel bir web uygulamasıdır. Hizmet herhangi bir ticari kesintisizlik garantisi (SLA),
                                süreklilik taahhüdü veya veri kaybına karşı ticari güvence olmaksızın &quot;olduğu gibi&quot;
                                ve &quot;mevcut olduğu kadarıyla&quot; sunulur. Geliştirici hizmeti dilediği zaman
                                güncelleyebilir, sınırlayabilir veya sonlandırabilir.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                2. Üyelik, Yaş Şartı ve Hesap Güvenliği
                            </Typography>
                            <Typography variant="body2">
                                Platforma yalnızca 18 yaşından büyük (veya bulunduğu yargı bölgesinde reşit kabul
                                edilen) kişiler üye olabilir. Kayıt sırasında e-posta doğrulaması yapılmamaktadır;
                                girdiğiniz e-posta adresinin size ait olmasından ve hesabınız için güçlü bir şifre
                                belirleyip gizli tutmaktan bizzat sorumlusunuz. Başkasına ait bir e-posta adresiyle
                                izinsiz hesap açıldığı tespit edilirse hesap bildirim üzerine kaldırılır.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                3. Yasaklı Kullanımlar
                            </Typography>
                            <Typography variant="body2">
                                Kullanıcılar platformu aşağıdaki amaçlarla kesinlikle kullanamaz:
                            </Typography>
                            <Typography variant="body2" component="ul" sx={{ mt: 1, mb: 0, pl: 2.5, lineHeight: 1.75 }}>
                                <li>Oltalama (phishing), kimlik hırsızlığı veya kullanıcıları yanıltıcı sahte formlar oluşturma;</li>
                                <li>Şifre, banka/kredi kartı bilgisi, finansal hesap bilgisi veya giriş kodu toplama;</li>
                                <li>T.C. kimlik numarası, sağlık bilgisi, biyometrik veri veya diğer özel nitelikli kişisel verileri hukuka aykırı şekilde toplama;</li>
                                <li>Hakaret, tehdit, nefret söylemi, taciz, müstehcenlik veya yürürlükteki mevzuata aykırı içerik yayınlama;</li>
                                <li>Otomatik botlarla spam yapma, hizmetin güvenliğini veya hız limitlerini aşmaya çalışma.</li>
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                4. İçerik ve Veri Sorumluluğu
                            </Typography>
                            <Typography variant="body2">
                                Platformda oluşturulan anket başlıkları, sorular, şıklar ve açıklamalar tamamen ilgili
                                anketi oluşturan kullanıcıya aittir. Anket sahipleri, özellikle herkese açık link
                                paylaştıklarında katılımcılarına karşı veri toplama amacı ve hukuki yükümlülükler
                                bakımından bizzat sorumludur. Survey App yalnızca teknik barındırma altyapısı sağlar
                                ve kullanıcıların oluşturduğu anket içeriklerini önceden onaylamaz veya içeriklerden
                                sorumlu tutulamaz.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                5. Adil Kullanım ve Kaynak Kotaları
                            </Typography>
                            <Typography variant="body2">
                                Platformun tüm kullanıcılar için ücretsiz ve kararlı kalabilmesi amacıyla standart
                                kullanıcı hesaplarında en fazla 25 anket, 200 soru ve 50 cevap şablonu limiti uygulanır.
                                Altyapıyı aşırı yükleyen veya kotaları aşmaya çalışan hesaplar kısıtlanabilir.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                6. İhlal Bildirimi (Uyar-Kaldır) ve Hesap Kapatma
                            </Typography>
                            <Typography variant="body2">
                                Herkese açık bir anketin oltalama, taciz veya hukuka aykırılık içerdiğini düşünüyorsanız
                                anket sayfasındaki &quot;Kötüye Kullanım Bildir&quot; bağlantısından veya{' '}
                                <Link href="mailto:contact@ersinelmas.com" color="secondary" sx={{ fontWeight: 600 }}>
                                    contact@ersinelmas.com
                                </Link>{' '}
                                adresinden bize bildirebilirsiniz. İşletmeci, ihlal bildirimi veya tespit hâlinde
                                ilgili anketi ya da hesabı önceden bildirim yapmaksızın askıya alma veya kalıcı olarak
                                silme hakkını saklı tutar.
                            </Typography>
                        </Box>

                        <Box>
                            <Typography variant="h6" component="h2" sx={{ mb: 1, fontSize: '1.05rem' }}>
                                7. Sorumluluğun Sınırlandırılması ve Gizlilik
                            </Typography>
                            <Typography variant="body2">
                                Uygulamanın kullanımından veya kullanılamamasından doğabilecek doğrudan ya da dolaylı
                                zararlardan işletmeci sorumlu tutulamaz. Kişisel verilerin işlenmesine ilişkin detaylı
                                bilgi için{' '}
                                <Link component={RouterLink} to="/privacy" color="secondary" sx={{ fontWeight: 600 }}>
                                    Gizlilik Politikası ve Aydınlatma Metni
                                </Link>
                                &apos;ni inceleyebilirsiniz.
                            </Typography>
                        </Box>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
}

export default TermsOfUsePage;
