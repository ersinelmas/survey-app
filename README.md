# Survey App

Kullanıcıların kendi anket/soru/cevap şablonlarını oluşturup yönettiği ve anketleri hem atanan kullanıcılar hem de (isteğe bağlı) herkese açık bir link üzerinden üyeliksiz kişilerin doldurabildiği bir web uygulaması. İçerik erişimi role değil, **sahipliğe** dayanır: her kullanıcı yalnızca kendi oluşturduğu ve sistemin sunduğu varsayılan içerikleri görür/düzenler.

## Canlı Demo

**[surveyapp.ersinelmas.com](https://surveyapp.ersinelmas.com)**

`/register` sayfasından kendi hesabınızı oluşturup kendi anket/soru/şablonlarınızı oluşturabilir, anketlerinizi atayabilir ya da herkese açık link ile paylaşabilirsiniz. Platform yönetimi yetkisine (`IsAdmin`) sahip bir hesap sistemde mevcuttur ancak bilgileri paylaşılmamaktadır.

## Kullanılan Teknolojiler

**Backend**
- .NET 8 Web API, Clean Architecture (Core / Application / Infrastructure / API katmanları)
- Entity Framework Core 8 (Code-First, Migrations)
- PostgreSQL 16 (Docker ile çalıştırılır)
- JWT tabanlı kimlik doğrulama (15 dk access token bellekte + `HttpOnly; Secure; SameSite=Lax` cookie içinde SHA-256 hash'li refresh token, rotation ve reuse detection ile), sahiplik bazlı yetkilendirme (`OwnerId` + platform yönetimi için `IsAdmin` bayrağı)
- Kayıt sırasında yasal onay kaydı (`LegalAcceptedAt` / `LegalAcceptedVersion`), `Registration:Enabled` acil kayıt kilidi, tam e-posta eşleşmeli kullanıcı arama (KVKK veri ifşası önleme) ve kullanıcı başı kaynak kotaları (25 anket / 200 soru / 50 şablon)
- BCrypt ile şifre hashleme (minimum 8 karakter, 5 başarısız denemede 15 dk lockout)
- Built-in rate limiting (`CF-Connecting-IP` + `ForwardedHeaders` doğrulamalı; auth, token yenileme, public anket gönderimi ve kullanıcı arama endpoint'lerinde ayrı limitler)
- FluentValidation (12.x `ValidationActionFilter` ile)
- xUnit + Moq ile unit testler

**Frontend**
- React 19 + TypeScript (`strict: true`, Vite 8 code-splitting)
- Material-UI (MUI), aydınlık/karanlık tema desteği (`Sistem / Aydınlık / Karanlık`), `@fontsource` ile yerel barındırılan yazı tipleri (sıfır 3. parti font CDN isteği)
- React Router 7 (lazy route yükleme, korumalı route'lar, `?redirect=` desteği)
- Canlı Dashboard, anket doldurmada ilerleme çubuğu + tıklanabilir şık kartları, raporlarda yüzdelik dağılım çubukları ve UTF-8 BOM'lu CSV dışa aktarma
- `/terms` (Kullanım Koşulları), `/privacy` (KVKK Aydınlatma Metni), kayıt onay kutusu ve herkese açık anketlerde kötüye kullanım bildirim mekanizması
- Axios (`withCredentials: true`, otomatik sessiz token yenileme, `BroadcastChannel` ile çoklu sekme senkronizasyonu)
- Context API (`AuthContext`, memoize `SnackbarContext`) + `ErrorBoundary`

**Deployment**
- Docker (backend + Postgres, 1 GB RAM bellek limitleri, `/health` check, DataProtection key kalıcılığı) + Caddy (otomatik HTTPS reverse proxy) — Oracle Cloud
- Cloudflare Workers Static Assets (frontend + `_headers` CSP), Cloudflare (DNS, Full Strict HTTPS, proxy)
- GitHub Actions: Backend (`test` → GHCR'a imaj push → Oracle VM'e SSH ile `docker compose pull && up -d --no-build` + healthcheck) ve Frontend (`lint` + `build` CI)

## Mimari Kararlar

- **Clean Architecture**: Core katmanı hiçbir şeye bağımlı değil (sadece entity ve interface'ler). Application katmanı use-case'leri, validator'ları ve DTO'ları içerir, framework/veritabanı detaylarından habersizdir. Infrastructure, EF Core, `IUnitOfWork` ve dış servis implementasyonlarını barındırır. API katmanı en dışta, controller'lar, filter'lar ve DI konfigürasyonu burada.
- **Repository Pattern & Unit of Work**: Her domain nesnesi (`User`, `Survey`, `Question`, `AnswerTemplate`, `SurveyAssignment`, `SurveyResponse`, `RefreshToken`) için ayrı repository interface'i (Core) ve implementasyonu (Infrastructure) var; çok adımlı işlemler `IUnitOfWork` transaction'ları içinde yürütülür.
- **Veri bütünlüğü**: Kullanılan bir soru, cevap şablonu veya geçmiş yanıtı bulunan soru silinemez/bozulamaz. Bir anketin kullanıcı ataması güncellenirken, daha önce tamamlanmış atamalar korunur.
- **Güvenlik**: JWT access token'lar 15 dakika geçerli ve tarayıcı belleğinde tutulur; sayfa yenilendiğinde veya süresi dolduğunda tarayıcı `HttpOnly` refresh cookie üzerinden sessizce yeni access token alır. Refresh token'lar veritabanında SHA-256 hash'li tutulur ve rotation + reuse detection ile korunur.
- **Sahiplik ve Hesap Yönetimi**: İçerik erişimi kullanıcı bazlı sahipliğe (`OwnerId`) dayanır; varsayılanlar (`OwnerId = null`) "kendime kopyala" ile klonlanır. Kullanıcılar `/profile` sayfasından şifre değiştirebilir, tüm verilerini JSON olarak dışa aktarabilir ve hesaplarını kalıcı olarak silebilir (başka kullanıcıların anketlerine verdikleri yanıtlar `SubmissionId` korunarak anonimleştirilir).
- **Soru Tipleri, Zorunlu/Opsiyonel & Herkese Açık Anketler**: Tekli seçim (`SingleChoice`), çoktan seçmeli (`MultipleChoice`, 2–10 şık şablonlarıyla) ve serbest metin (`FreeText`) soruları desteklenir; her soru anket bazında **Zorunlu** veya **Opsiyonel** işaretlenebilir. Herkese açık anketlerde (`IsPublic`) üyeliksiz katılım veya zorunlu üyelik seçilebilir.
- **Yasal Uyum ve Kötüye Kullanım Önleme**: Kayıt sırasında Kullanım Koşulları ve Gizlilik Politikası onayı zaman damgası ve sürüm bilgisiyle kaydedilir; kullanıcı arama yalnızca tam e-posta eşleşmesiyle çalışır; herkese açık anketlerde kullanıcı içeriği uyarısı ve ihlal bildirim bağlantısı sunulur; admin moderasyon görünümü üzerinden tüm anketler izlenebilir.

## Kurulum ve Çalıştırma (Local Geliştirme)

### Gereksinimler
- .NET 8 SDK
- Node.js 20+
- Docker Desktop

### 1. Veritabanını başlat
```bash
cp .env.example .env
# .env içindeki POSTGRES_PASSWORD değerini doldurun (veya sadece postgres container'ını başlatın)
docker compose up -d postgres
```

### 2. Backend secrets'ını ayarla
JWT imzalama anahtarı ve admin seed şifresi kod/appsettings içinde tutulmaz, User Secrets üzerinden okunur. İlk kurulumda bir kere ayarlanması gerekir:
```bash
cd backend/src/SurveyApp.Api
dotnet user-secrets set "Jwt:Key" "<en az 32 karakterlik bir gizli anahtar>"
dotnet user-secrets set "AdminSeed:Password" "<admin kullanıcı için bir şifre>"
```

### 3. Backend'i çalıştır
```bash
cd backend
dotnet ef database update --project src/SurveyApp.Infrastructure --startup-project src/SurveyApp.Api
cd src/SurveyApp.Api
dotnet run
```
Backend `http://localhost:5092` üzerinde ayağa kalkar. Swagger arayüzü: `http://localhost:5092/swagger`

### 4. Frontend'i çalıştır
```bash
cd frontend
npm install
npm run dev
```
Frontend `http://localhost:5173` üzerinde ayağa kalkar.

### Testleri ve Kontrolleri Çalıştırma
```bash
# Backend unit testleri
dotnet test backend/tests/SurveyApp.Application.Tests/SurveyApp.Application.Tests.csproj

# Frontend lint ve build
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Proje Yapısı

```
backend/
  src/
    SurveyApp.Core/            → Entity'ler, enum'lar, repository ve UoW interface'leri
    SurveyApp.Application/     → DTO'lar, validator'lar, servisler (use-case'ler), exception'lar
    SurveyApp.Infrastructure/  → EF Core, repository'ler, migration'lar, JWT/hash servisleri
    SurveyApp.Api/             → Controller'lar, middleware'ler, filter'lar, Program.cs
  tests/
    SurveyApp.Application.Tests/ → xUnit + Moq unit testleri
frontend/
  public/                      → Statik varlıklar ve Cloudflare _headers (CSP)
  src/
    api/         → axios instance (cookie refresh + bellek içi token) ve endpoint çağrıları
    components/  → paylaşılan UI parçaları (Layout, ProtectedRoute, ErrorBoundary, ConfirmDialog, vb.)
    context/     → AuthContext, SnackbarContext ve hook'ları
    hooks/       → paylaşılan custom hook'lar (useCrudPage)
    pages/       → lazy-loaded sayfa component'leri
    types/       → backend DTO'larının TypeScript karşılıkları
    utils/       → tarih, redirect güvenliği ve form yardımcıları
scripts/
  backup-postgres.sh           → Otomatik günlük PostgreSQL yedekleme scripti
```

## Bilinen Sınırlamalar

- Üyeliksiz herkese açık anketlerde mükerrer gönderim tarayıcıya özel rastgele bir `respondentToken` ile sınırlandırılır (farklı tarayıcı/gizli sekmeden tekrar gönderime karşı mutlak garanti değildir).
- Üyelik kaydı sırasında e-posta doğrulama kodu gönderilmez (SMTP bağımlılığı bulunmaz); başkası adına izinsiz açılan hesaplar `contact@ersinelmas.com` üzerinden kaldırılır.
