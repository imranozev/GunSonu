# GünSonu

Market ve fırınların gün sonunda kalan, tüketimi güvenli ürünlerini konum tabanlı bir mobil uygulamayla ihtiyaç sahiplerine ulaştıran platform.

**Ekip:** Elif Selay Yener (mobil, arayüz) · İmran Özev (sunucu, veritabanı, yönetim paneli)

## Klasör yapısı

```
GunSonu/
├── docker-compose.yml        PostgreSQL + PostGIS, Redis
├── backend/                  NestJS + TypeORM
│   └── src/
│       ├── common/enums.ts   rol, kategori, durum enum'ları
│       └── modules/
│           ├── kullanici/    Kullanici entity + modül
│           ├── isletme/      Isletme (konum: geography Point, GiST indeks)
│           ├── ilan/         Ilan (stok CHECK kısıtları)
│           ├── rezervasyon/  Rezervasyon (ilan+kullanıcı benzersiz)
│           └── degerlendirme/ Degerlendirme (rezervasyona 1:1)
└── mobile/                   Flutter
    └── lib/
        ├── core/tema.dart    renk paleti ve tema
        ├── models/ilan.dart
        ├── data/ornek_veri.dart   API hazır olana kadar örnek veri
        └── features/
            ├── harita/       harita + yakın ilanlar listesi
            ├── ilan/         ilan detayı ve rezervasyon
            ├── rezervasyon/  (iskelet) QR ile teslim
            └── profil/       (iskelet)
```

## Çalıştırma

### Veritabanı ve Redis
```bash
docker compose up -d
```
`postgis/postgis` imajı PostGIS eklentisini `gunsonu` veritabanında otomatik açar.

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run start:dev      # http://localhost:3000/api
```
Şema yalnızca migration'larla değişir (`backend/src/database/migrations/`). Sunucu açılışta bekleyen migration'ları uygular (`DB_MIGRATION_CALISTIR=false` ile kapatılır).
```bash
npm run migration:run                                   # bekleyenleri uygula
npm run migration:show                                  # durum
npm run migration:revert                                # sonuncuyu geri al
npm run migration:generate src/database/migrations/Ad   # entity değişikliğinden yeni migration üret
```

Örnek veri (Bağcılar'da 3 işletme + filtre testleri için uzak/onaysız/süresi geçmiş/tükenmiş ilanlar):
```bash
npm run seed           # DİKKAT: tüm tabloları boşaltır
```

**Yakındaki ilanlar**
```
GET /api/ilanlar/yakin?enlem=41.0390&boylam=28.8567&yaricap=3000
```
`yaricap` metre cinsinden (100–10000, varsayılan 3000). Yalnızca onaylı işletmelerin, stoğu olan, teslim süresi ve son tüketim tarihi geçmemiş ilanları mesafeye göre sıralı döner (en fazla 50). Sorgu `ST_DWithin` ile `isletme.konum` GiST indeksini kullanır.

**API sözleşmesi:** sunucu çalışırken http://localhost:3000/api/docs (Swagger arayüzü, "Authorize" ile token girilip denenebilir). Sunucusuz: [docs/api/openapi.json](docs/api/openapi.json), `npm run openapi` ile güncellenir.

**Kimlik doğrulama** (telefon + SMS kodu → JWT). Giriş gerektiren her istekte `Authorization: Bearer <token>` gönderilir.
```
POST /api/auth/sms           { "telefon": "0532 123 45 67" }        → 204
POST /api/auth/sms/dogrula   { "telefon": "...", "kod": "123456" }   → { token, kullanici }
GET  /api/kullanicilar/ben                                          → kullanici
PATCH /api/kullanicilar/ben  { "ad_soyad": "Ayşe Yılmaz" }          → kullanici (telefon/rol değiştirilemez)
POST /api/kullanicilar/ben/basvuru { "ad_soyad", "kurum", "ilce", "referans_no"? } → kullanici (ihtiyaç sahibi başvurusu; belge istenmez, onay panelden)
GET  /api/kullanicilar/ben/rezervasyonlar?sayfa=1&adet=20&durum=     → { toplam, sayfa, adet, kayitlar }
PUT  /api/kullanicilar/ben/bildirim { "acik", "token"?, "enlem"?, "boylam"? } → yakındaki (3 km) yeni ilan bildirimi; kapatınca token ve konum silinir
```
- Roller: `alici` (ihtiyaç sahibi), `isletme`, `yonetici`. İlk girişte `alici` hesabı açılır, kurum onaylayana kadar (`dogrulama_durumu: beklemede`) rezervasyon yapamaz.
- SMS sağlayıcısı şimdilik sahte: kod sunucu günlüğüne yazılır; `.env`'de `SMS_SAHTE_KOD=123456` ile sabitlenir. Üretimde (`NODE_ENV=production`) sahte sağlayıcı açılmaz.
- Seed hesapları: işletme sahibi `0555 000 00 00`, onaylı alıcılar `0555 000 00 01`–`0555 000 00 10`, yönetici `0555 000 00 99`.
- Geçiş dönemi: `GELISTIRME_KIMLIK_BASLIGI=true` iken `x-kullanici-id` başlığı da kabul edilir (üretimde her zaman kapalı).
- Testler: `createdb gunsonu_test && npm test` (birim + uçtan uca, ayrı veritabanında).

**İşletme başvurusu** (giriş yapmış herkes; yönetici onaylayınca sahibi `isletme` rolüne geçer)
```
POST /api/isletmeler         { ad, tur, adres, enlem, boylam, kapanis_saati }  → isletme (onayli_mi: false)
GET  /api/isletmeler/benim                                                      → [isletme]
GET  /api/isletmeler/benim/rapor?ay=2026-11      (isletme) → aylık israf/bağış raporu
GET  /api/ilanlar/benim?sayfa=1&adet=20          (isletme) → kendi ilanları: durum, bekleyen/teslim edilen adet
POST /api/ilanlar/:id/fotograf  (isletme, multipart "fotograf") → { foto_url }  JPEG/PNG/WebP, en fazla 5 MB
```
İlanın teslim bitişi işletmenin kapanış saatini geçemez (06:00'dan önce kapananlar gece yarısından sonra kapanmış sayılır).

**Yönetim paneli:** http://localhost:3000/yonetim (yalnızca `yonetici`). Kurum onayı, askıya alma, işletme onayı, ilan kaldırma. API: `/api/yonetim/*` (Swagger'da).
```bash
npm run yonetici-yap -- 0555 000 00 99   # ilk yöneticiyi ata (seed'de bu numara zaten yönetici)
```

**Rezervasyon** (`alici` rolü; teslim `isletme` rolü)
```
POST   /api/rezervasyonlar          { "ilan_id": "...", "adet": 2 }   → QR kodu, son_gecerlilik
DELETE /api/rezervasyonlar/:id                                       → kullanıcı iptali, stok iade
POST   /api/rezervasyonlar/teslim   { "qr_kodu": "..." }              → işletme okutur
POST   /api/rezervasyonlar/:id/degerlendirme { "puan": 5, "yorum"?, "sikayet_mi"? } → teslimden sonra 7 gün içinde bir kez
```
Fırın ürünü vermediği için süresi dolan rezervasyonda yalnızca şikâyet açılabilir. Şikâyetler yönetim panelinde ("Şikâyetler" sekmesi) incelenir; puan ortalaması işletmenin aylık raporunda görünür.
- **Yarış durumu:** stok tek bir koşullu `UPDATE ... WHERE kalan_adet >= :adet RETURNING` ile düşürülür ([rezervasyon.service.ts](backend/src/modules/rezervasyon/rezervasyon.service.ts)). Gösterim: `node scripts/yaris-testi.mjs` (sunucuda `GELISTIRME_KIMLIK_BASLIGI=true`), 10 alıcı stoğu 3 olan ilana aynı anda istek atar; 3'ü alır, stok 0'da kalır.
- **60 dk süre:** rezervasyon Redis'e TTL ile yazılır; anahtar silinince gelen `expired` olayı rezervasyonu `suresi_doldu` yapar, stoğu iade eder, kullanıcıya ihlal yazar (3 ihlal → 7 gün askı). Redis olayı kaçarsa dakikada bir çalışan veritabanı taraması aynı işi yapar ([rezervasyon-suresi.service.ts](backend/src/modules/rezervasyon/rezervasyon-suresi.service.ts)). Demo için `.env` içinde `REZERVASYON_SURESI_SN=30`.

### Mobil
```bash
cd mobile
flutter create . --org com.gunsonu --platforms=android,ios   # android/ ve ios/ klasörlerini üretir
flutter pub get
flutter run
```
Harita OpenStreetMap (`flutter_map`) ile çalışır, API anahtarı gerekmez.

API adresi varsayılan olarak Android emülatöründe `http://10.0.2.2:3000/api`, iOS simülatöründe `http://localhost:3000/api`. Gerçek cihazda bilgisayarın yerel IP'sini verin:
```bash
flutter run --dart-define=API_URL=http://192.168.1.20:3000/api
```
Debug modda sunucuya ulaşılamazsa örnek veri gösterilir.

**SMS ile giriş (Profil sekmesi):** mobil `POST /auth/sms { telefon }` → `POST /auth/sms/dogrula { telefon, kod }` → `{ token, kullanici }` ve `GET /kullanicilar/ben` sözleşmesini bekler. Onaysız alıcı profilden ihtiyaç sahibi başvurusu yapar: `POST /kullanicilar/ben/basvuru { ad_soyad, kurum, ilce, referans_no? }` → güncel kullanıcı (`basvuru_zamani` dolu). KVKK gereği kimlik/gelir belgesi istenmez; onayı yönlendiren kurum verir. Oturum cihazda saklanır; istekler `Authorization: Bearer` ile birlikte geçiş süresince `x-kullanici-id` de gönderir. Backend'de giriş yokken debug modda `123456` koduyla geliştirme hesabına girilir.

`flutter create` sonrası eklenmesi gereken platform ayarları:
- **Android** `android/app/src/main/AndroidManifest.xml`: `<uses-permission android:name="android.permission.INTERNET"/>`, `<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/>`, `<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>`; geliştirmede HTTP için `<application android:usesCleartextTraffic="true" ...>`
- **iOS** `ios/Runner/Info.plist`: `NSLocationWhenInUseUsageDescription` (ör. "Yakınındaki ürünleri göstermek için konumunu kullanıyoruz."); geliştirmede HTTP için `NSAppTransportSecurity` → `NSAllowsLocalNetworking = true`

## Durum
**Bitti**
- [x] Sunucu: NestJS, PostgreSQL + PostGIS, TypeORM migration'ları
- [x] Yakın ilanlar (`ST_DWithin`), atomik stok düşürme, 60 dk süre (Redis TTL + veritabanı taraması)
- [x] Kural motoru: tarih, kategori, soğuk zincir, 15 dk, kapanış saati; saat dilimi İstanbul'a sabit
- [x] SMS (sahte sağlayıcı) + JWT ile giriş, roller, profil, ihtiyaç sahibi başvurusu
- [x] İşletme: başvuru, kendi ilanları, aylık israf/bağış raporu
- [x] Değerlendirme ve şikâyet
- [x] İlan fotoğrafı (sunucu diskinde `backend/yuklemeler/`, `YUKLEME_KLASORU` ile değiştirilebilir)
- [x] Yönetim paneli (`/yonetim`): kurum onayı, askı, işletme onayı, ilan kaldırma, şikâyetler
- [x] API sözleşmesi: Swagger (`/api/docs`) ve [docs/api/openapi.json](docs/api/openapi.json); `npm test` ile birim + uçtan uca testler
- [x] Mobil: harita, rezervasyon, QR, profil, SMS ile giriş, başvuru formu
- [x] Mobil işletme: panel (aylık rapor + ilanlarım), ilan ekleme ve fotoğraf, QR okutarak teslim (elle giriş yedeği)
- [x] Mobil değerlendirme: teslimde puan, süresi dolanda şikâyet

**Sırada**
- [ ] Gerçek SMS: Netgsm hazır (`SMS_SAGLAYICI=netgsm` + `NETGSM_*`); hesap bilgileri girilecek
- [ ] Bildirim: sunucu FCM'ye hazır (`FCM_HIZMET_HESABI`); Firebase projesi ve mobil `firebase_messaging` kurulumu gerekiyor
- [ ] Redis ve Docker ile uçtan uca canlı deneme; bulutta yayına alma
- [ ] Uygulamayı Android/iOS cihazda çalıştırmak (web derlemesinde uçtan uca denendi)
