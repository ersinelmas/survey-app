# Survey App — Frontend

React 19 + TypeScript (`strict: true`) + Material UI + Vite 8 tabanlı istemci uygulaması.

## Özellikler

- **Tema & Erişilebilirlik:** Aydınlık ve karanlık mod geçişi (`Sistem / Aydınlık / Karanlık`), klavye/ekran okuyucu uyumu ve `@fontsource` ile yerel sunulan yazı tipleri (`Inter`, `Space Grotesk`, `IBM Plex Mono`).
- **Anket Oluşturma & Doldurma:** Cevap şablonları için hızlı başlangıç kalıpları, soru bazında **Zorunlu / Opsiyonel** ayarı, yukarı/aşağı sıralama, sticky ilerleme çubuğu ve tıklanabilir şık kartları.
- **Raporlama:** Soru bazlı yüzdelik dağılım çubukları ve UTF-8 BOM'lu güvenli CSV dışa aktarma.
- **Yasal Sayfalar & Güvenlik:** `/terms` (Kullanım Koşulları), `/privacy` (KVKK Aydınlatma Metni), kayıt onay kutusu, herkese açık anketlerde kötüye kullanım bildirimi ve katı `Content-Security-Policy` (`public/_headers`).

## Geliştirme Komutları

```bash
npm install
npm run dev     # http://localhost:5173
npm run lint    # ESLint kontrolü
npm run build   # tsc -b + Vite production build (dist/)
```

Ortam değişkenleri için `.env.example` dosyasını `.env` olarak kopyalayıp `VITE_API_URL` değerini ayarlayabilirsiniz (varsayılan: `http://localhost:5092/api`).
