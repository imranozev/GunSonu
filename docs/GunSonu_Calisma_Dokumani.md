# GünSonu — Final Sunumu Çalışma Dokümanı

**Hazırlayanlar:** Elif Selay Yener · İmran Özev
**Ders:** Bilgisayar Mühendisliği 4. sınıf proje dersi
**Belgenin dayandığı durum:** GitHub `main` dalı, 30 Kasım 2026 (PR #19 birleştirildikten sonra)

> **Bu belge nasıl okunmalı?** Yazılan her bilgi, depodaki kod, dosyalar ve git geçmişi incelenerek doğrulandı. Doğrulanamayan yerlere **[DOLDURULACAK: …]** yazıldı; bunları ikimiz birlikte tamamlayacağız. Dosya yolları depo köküne göredir (ör. `backend/src/...`).

---

## İçindekiler

1. Kısa özet
2. İlk sunumdan son hâle: plan ve gerçekleşen
3. Kullanıcı rolleri ve uygulama akışı
4. Sistem mimarisi
5. Veri modeli
6. Önemli algoritmalar ve kurallar
7. API uç noktaları
8. Ekranlar
9. Testler
10. Proje yönetimi ve birlikte çalışma
11. Projeyi çalıştırma ve demo hazırlığı
12. Eksikler, bilinen sorunlar ve gelecek planı
13. Perşembe sunum planı ve canlı demo senaryosu
14. Hocanın sorabileceği 20 soru ve cevapları
15. Terimler sözlüğü

---

## 1. Kısa özet

**GünSonu**, fırın, market ve pastanelerin gün sonunda ellerinde kalan ama hâlâ tüketilebilir ürünleri, yakınlarındaki **kurum onaylı ihtiyaç sahiplerine** ücretsiz ulaştıran konum tabanlı bir platformdur.

**Çözdüğü problem:** Fırın ve marketlerde son tüketim gününe gelen ya da ertesi gün satılamayacak ürünler, yenebilir durumda olsalar bile çoğunlukla çöpe gider. Aynı mahallede bu yiyeceğe ihtiyacı olan aileler vardır, ama ikisini hızlıca buluşturan bir kanal yoktur. İlk sunumda bu problemi şu kaynaklarla anlattık: UNEP Food Waste Index 2024, Sıfır Atık Vakfı 2025 raporu ve TGDF ekmek israfı açıklaması. Sayılar ilk sunumun 3. slaytındadır.

**Nasıl çalışır (tek cümle):**
1. İşletme ürünü ekler.
2. Sunucu ürünü gıda güvenliği kurallarına göre denetler.
3. Ürün haritada yayınlanır.
4. Onaylı ihtiyaç sahibi ürünü ayırtır.
5. 60 dakika içinde işletmeye gidip QR kodunu okutarak ürünü teslim alır.

**Sistemin parçaları:**

| Parça | Teknoloji | Klasör |
|---|---|---|
| Sunucu (API) | NestJS (TypeScript) | `backend/` |
| Veritabanı | PostgreSQL + PostGIS | migration'lar: `backend/src/database/migrations/` |
| Mobil uygulama | Flutter | `mobile/` |
| Yönetim paneli | Sade HTML/CSS/JavaScript, sunucu tarafından `/yonetim` adresinde sunulur | `backend/yonetim-paneli/` |
| Süre sayacı | Redis (yoksa veritabanı taraması devreye girer) | `backend/src/redis/`, `backend/src/modules/rezervasyon/` |

**Bugünkü durum:**
- Sunucu, mobil uygulama ve yönetim paneli çalışıyor.
- Sunucuda 143 test, mobilde 18 test var ve hepsi geçiyor. İkisi de 2 Aralık 2026'da Elif'in Windows bilgisayarında tekrar çalıştırıldı: sunucu testleri Docker'daki PostGIS + Redis ile, mobil testler Flutter 3.50.1 ile.
- Mobil uygulama **web derlemesinde** gerçek sunucuya bağlanarak uçtan uca denendi. 2 Aralık'ta Elif de `flutter run -d web-server` ile açtı: harita, SMS ile giriş ve başvuru formu çalıştı. Başvuru → yönetim panelinde onay → rezervasyon (QR) akışı API ve panel üzerinden baştan sona denendi.
- Android ya da iPhone cihazda **henüz çalıştırılmadı**.
- Gerçek SMS, Firebase bildirimi ve bulut yayını için hesap gerekiyor. Bunlar bölüm 12'de anlatılıyor.

---

## 2. İlk sunumdan son hâle: plan ve gerçekleşen

Kaynak: İlk sunum `GunSonu_Sunum_v3.pdf` (Ekim 2026, Masaüstü'nde; depoda değil), karşılaştırıldığı kod: `main` dalı.

**Durum anahtarı:**
- **Yapıldı:** kodda var ve çalıştırılarak denendi.
- **Kısmen:** bir kısmı var ya da kod var ama canlı denenmedi.
- **Yapılmadı:** kodda yok.
- **Kapsam dışı:** bilinçli olarak çıkarıldı.

### 2.1 Özellikler

| İlk sunumdaki plan | Durum | Açıklama / neden |
|---|---|---|
| Konum tabanlı harita ve yakın ilan listesi | Yapıldı | PostGIS `ST_DWithin` sorgusu, mobilde `flutter_map` (OpenStreetMap). Google Maps yerine OSM kullandık; API anahtarı gerektirmiyor. |
| İşletme ilanı: fotoğraf, adet, kategori, son tarih | Yapıldı | Fotoğraf isteğe bağlı; JPEG/PNG/WebP, en fazla 5 MB, dosya içeriği kontrol ediliyor. |
| Kural motoru: kategori ve tarih denetimi, uygun değilse ret | Yapıldı | `backend/src/modules/ilan/ilan.kurallari.ts` (bölüm 6.4). |
| Rezervasyon, stok anında düşer | Yapıldı | Tek SQL sorgusuyla atomik düşürme. 10 eşzamanlı istekle denendi (bölüm 6.2). |
| 60 dakikalık süre, dolunca iptal ve ürün listeye döner | Yapıldı | Redis yolu 2 Aralık 2026'da Elif'in bilgisayarında (Redis Docker'da) **canlı denendi ve çalıştı** (bölüm 6.3). Redis yokken dakikada bir çalışan **yedek veritabanı taraması** aynı işi yapıyor; İmran'ın Mac'inde Redis olmadığı için orada bu yol çalışıyor. |
| QR kodu ile teslim | Yapıldı | Alıcıda QR gösterimi ve işletmede okutma ekranı var. Kamerayla okutma **gerçek cihazda denenmedi**; web'de kod elle girilerek denendi. |
| Kapanış saatinden sonra ilan otomatik kalkar | Yapıldı | Teslim bitişi kapanış saatinden sonra olamaz, bu yüzden ilan en geç kapanışta haritadan düşer. |
| Teslim sonrası iki taraf da değerlendirme yapar | Kısmen | Yalnızca **alıcı** değerlendiriyor (1–5 puan ya da şikâyet). İşletmenin alıcıyı değerlendirmesi yok; damgalanmayı önlemek için alıcının adı işletmeye hiç gösterilmiyor. |
| Yeni ilanda yakındakilere anlık bildirim (Firebase) | Kısmen | Sunucu tarafı hazır: 3 km içindeki, bildirimi açık, onaylı alıcılar seçiliyor ve FCM'e gönderim kodu yazıldı. Testler sahte sağlayıcıyla geçiyor. **Firebase projesi yok, mobilde `firebase_messaging` yok, mobilde bildirim ayarı ekranı yok.** |
| SMS koduyla telefon doğrulama | Kısmen | Giriş akışı tam çalışıyor, ama **sahte SMS** sağlayıcısıyla: kod sunucu günlüğüne yazılıyor, geliştirmede hep `123456`. Netgsm bağlantı kodu yazıldı ve test edildi; hesap bilgisi girilmediği için gerçek SMS gitmiyor. |
| Güvenli giriş (JWT) | Yapıldı | `@nestjs/jwt`, süre 7 gün (`JWT_SURESI=7d`), rol kontrolü. |
| İhtiyaç sahibi başvurusu ve kurum onayı | Yapıldı | Mobil başvuru formu; yönetim panelinde onay ya da ret. Belge istenmiyor (asgari veri). |
| Onay belirli aralıklarla yenilenir | Yapılmadı | Kodda onay yenileme ya da süre yok. |
| Günlük 2 rezervasyon, kişi başı limit, 60 dk, 3 gelmeme = 7 gün askı, aynı ilana tekrar başvuru engeli | Yapıldı | `backend/src/modules/rezervasyon/rezervasyon.kurallari.ts`. |
| Bu değerler yönetici panelinden değiştirilebilir | Yapılmadı | Değerler kodda sabit; değiştirmek için kod değişikliği gerekiyor. |
| Teslimi en az 15 dk kalan ilan ayırtılamaz | Yapıldı | İlk sunumda yoktu, sonradan eklendi. Kişi yetişemeyecekse haksız "gelmedi" cezası almasın diye. |
| Web yönetim paneli (React ile) | Kısmen (teknoloji değişti) | React yerine sade HTML/CSS/JavaScript ile yapıldı; ayrı kurulum gerektirmiyor, sunucuyla birlikte açılıyor. Özellikler: onay bekleyenler, kullanıcılar (onay/ret/askı), işletmeler (onay), ilanlar (yayından kaldırma), şikâyetler. |
| Yöneticinin istatistik paneli | Kısmen | Panelde özet sayılar var (ör. bekleyen onay, açık şikâyet). Grafikli istatistik paneli yok. |
| İşletmenin aylık israf ve bağış raporu | Yapıldı | `GET /isletmeler/benim/rapor`; mobil işletme panelinde gösteriliyor. |
| İşletme başvurusu ve doğrulama | Kısmen | API var (`POST /isletmeler`) ve panelde onaylanıyor. **Mobilde işletme başvuru ekranı yok**; başvuru şimdilik API veya Swagger üzerinden yapılıyor. |
| "İsrafı azaltan işletme" rozeti | Yapılmadı | — |
| Docker ile kurulum | Kısmen | PostGIS ve Redis, Elif'in Windows bilgisayarında Docker konteynerlerinde (`docker run` ile) çalıştırıldı ve sunucu bunlarla denendi. `docker-compose.yml` dosyasının kendisi denenmedi. İmran'ın Mac'inde Docker yok; orada Postgres.app kullanıldı. |
| Bulutta 7/24 yayın | Yapılmadı | Sunucu yalnızca yerel bilgisayarda çalışıyor. |
| Pilot uygulama (Nisan, 1 mahalle, 5–10 işletme) | Yapılmadı | Takvimde Nisan'da. [DOLDURULACAK: pilot hâlâ planlanıyor mu?] |
| Kullanıcı testleri (Elif'in görevi) | Yapılmadı | Pilot uygulamada yapılacak. |
| İşletmelerle görüşme (Notion'da "Yapılacak") | [DOLDURULACAK] | Depoda kaydı yok. |
| Pişmiş hazır yemek | Kapsam dışı | İlk sunumda da "ilk sürümde kapsam dışı" denmişti; kategori listesinde yok. |
| Çiğ et, kremalı tatlı, açılmış ambalaj | Kapsam dışı | Gıda güvenliği nedeniyle kategori listesinde bilinçli olarak yok. |

### 2.2 Yasal ve etik önlemler (ilk sunumun 14. slaytı)

| Önlem | Durum | Nerede? |
|---|---|---|
| Alıcının adı işletmeye gösterilmez | Yapıldı | QR teslim yanıtı yalnızca `id, adet, urun_adi` döner (`TESLIM_SQL`). |
| Asgari veri: başvuruda kimlik ya da gelir belgesi istenmez | Yapıldı | `BasvuruKurumu` enum'u; fazladan alanlar reddediliyor (test var). |
| Açık rıza (KVKK aydınlatma onayı) | Yapıldı (başvuruda) | `mobile/lib/features/profil/basvuru_ekrani.dart`: onay kutusu işaretlenmeden başvuru gönderilemiyor. Aydınlatma metninin tam hâli yazılmadı. [DOLDURULACAK] |
| Konum yalnızca gerektiğinde | Kısmen | Mobil konumu yalnızca harita açılınca ya da yenilenince alır. Bildirim için saklanan konum ~1 km'ye yuvarlanır. |
| Damgalanmayı önleme: sade QR teslim | Yapıldı | — |

---

## 3. Kullanıcı rolleri ve uygulama akışı

Rol, veritabanında `kullanici.rol` alanıyla tutulur: `alici`, `isletme` ya da `yonetici` (`backend/src/common/enums.ts`).

### 3.1 Roller

**İhtiyaç sahibi (`alici`)**
- Telefon numarasıyla giriş yapar. İlk girişte hesabı otomatik açılır; varsayılan rol alıcıdır.
- Başvuru formunu doldurur: ad soyad, yönlendiren kurum (gıda bankası / belediye / SYDV / muhtarlık), ilçe ve isteğe bağlı referans no.
- Yönetici onaylayana kadar rezervasyon yapamaz (`dogrulama_durumu = onayli` olmalı).
- Haritayı **giriş yapmadan da** görebilir.
- Ayırtır, QR kodunu gösterir, iptal edebilir, teslimden sonra puan verir ya da şikâyet eder.

**İşletme (`isletme`)**
- Giriş yapan kişi işletme başvurusu yapar (`POST /isletmeler`). Yönetici başvuruyu onaylayınca hesabı `isletme` rolüne geçer.
- Ürün ekler (fotoğraf isteğe bağlı), kendi ilanlarını ve aylık raporunu görür.
- Alıcının QR kodunu okutarak teslimi kaydeder.
- Rezervasyon yapamaz.

**Yönetici / kurum (`yonetici`)**
- Web panelinden çalışır: `http://localhost:3000/yonetim`.
- İhtiyaç sahibi başvurularını onaylar ya da reddeder, kullanıcıyı askıya alır ya da askıyı kaldırır.
- İşletme başvurularını onaylar.
- Kurala aykırı ilanı yayından kaldırır. O ilanın bekleyen rezervasyonları, kullanıcılara ceza yazılmadan iptal edilir.
- Şikâyetleri okur ve "incelendi" olarak kapatır.
- İlk yönetici komut satırından atanır: `npm run yonetici-yap`.

### 3.2 Ana akış: ilan → kontrol → yayın → rezervasyon → QR teslim

```mermaid
sequenceDiagram
    participant I as İşletme (mobil)
    participant S as Sunucu (NestJS)
    participant V as Veritabanı (PostgreSQL+PostGIS)
    participant R as Redis
    participant A as İhtiyaç sahibi (mobil)

    I->>S: POST /ilanlar (ürün, adet, tarih, teslim aralığı, beyan)
    S->>S: Kural motoru denetler
    alt Kurala uymuyor
        S-->>I: 400 + hata listesi (ilan yayınlanmaz)
    else Uygun
        S->>V: İlanı kaydet
        S-->>I: 201 (ilan yayında)
        S-)A: (Firebase hazır olunca) 3 km içindekilere bildirim
    end
    A->>S: GET /ilanlar/yakin?enlem&boylam&yaricap
    S->>V: ST_DWithin ile yakındaki ilanlar
    S-->>A: Mesafeye göre sıralı liste
    A->>S: POST /rezervasyonlar (ilan, adet)
    S->>V: Limit kontrolleri + tek sorguda atomik stok düşürme
    S->>R: Süre sayacı (TTL = 60 dk)
    S-->>A: QR kodu + son geçerlilik
    A->>I: Dükkânda QR kodunu gösterir
    I->>S: POST /rezervasyonlar/teslim (qr_kodu)
    S->>V: durum = teslim (yalnızca bu işletmenin, süresi geçmemiş kaydı)
    S-->>I: "2 × Günlük Ekmek" (alıcı adı yok)
    A->>S: POST /rezervasyonlar/:id/degerlendirme (puan / şikâyet)
```

### 3.3 Diğer durumlar

| Durum | Ne olur? | Kural |
|---|---|---|
| Alıcı gelmedi (60 dk doldu) | Rezervasyon `suresi_doldu` olur, stok geri eklenir, alıcıya 1 ihlal yazılır | 3 ihlal → 7 gün askı, sayaç sıfırlanır |
| Alıcı kendisi iptal etti | Stok hemen geri eklenir | İhlal sayılmaz |
| Yönetici ilanı kaldırdı | İlan haritadan çıkar; bekleyen rezervasyonlar iptal olur | İhlal sayılmaz |
| Süresi dolan rezervasyon | Puan verilemez, yalnızca şikâyet açılabilir | Şikâyette yorum en az 10 karakter |
| Değerlendirme | Rezervasyon başına bir kez, en geç 7 gün içinde | Puan 1–5, yorum en fazla 500 karakter |

---

## 4. Sistem mimarisi

### 4.1 Şema

```mermaid
flowchart LR
    subgraph Istemciler["İstemciler"]
        M["Mobil uygulama<br/>Flutter<br/>(ihtiyaç sahibi + işletme)"]
        W["Yönetim paneli<br/>HTML/CSS/JS<br/>/yonetim"]
    end
    subgraph Sunucu["Sunucu — NestJS (TypeScript)"]
        API["REST API /api<br/>JWT + rol kontrolü<br/>Kural motoru"]
        SW["Swagger belgesi<br/>/api/docs"]
    end
    DB[("PostgreSQL 16<br/>+ PostGIS 3.4")]
    RD[("Redis 7<br/>süre sayacı")]
    SMS["SMS sağlayıcı<br/>sahte / Netgsm"]
    FCM["Firebase Cloud Messaging<br/>(hesap bekliyor)"]
    OSM["OpenStreetMap<br/>harita karoları"]

    M -- "HTTP + JSON, Bearer token" --> API
    W -- "HTTP + JSON" --> API
    M -- "harita görüntüsü" --> OSM
    API -- "TypeORM + ham SQL" --> DB
    API -- "SET ... PX / expired olayı" --> RD
    API -. "giriş kodu" .-> SMS
    API -. "yeni ilan bildirimi" .-> FCM
```

**Okuma:**
- Mobil uygulama ve yönetim paneli, sunucuyla HTTP üzerinden JSON alışverişi yapar.
- Sunucu, veritabanına TypeORM ve ham SQL ile; Redis'e `ioredis` kütüphanesiyle bağlanır.
- SMS ve Firebase dış servislerdir. Kesikli oklar, bu servislerin hesap beklediğini gösterir.

### 4.2 Teknoloji seçimleri ve nedenleri

| Teknoloji | Ne işe yarar? | Neden seçtik? |
|---|---|---|
| **NestJS** (Node.js + TypeScript) | Sunucu çatısı: istekleri karşılar, modüllere böler | Modüler yapı (her özellik bir modül: `ilan`, `rezervasyon`, `auth`…). Hazır doğrulama, guard ve Swagger desteği. TypeScript ile tür hataları derlemede yakalanır. |
| **Flutter** (Dart) | Mobil uygulama çatısı | Tek kodla Android, iOS ve web çıktısı. Web derlemesi sayesinde uygulamayı bilgisayarda tarayıcıda deneyebildik. |
| **PostgreSQL** | İlişkisel veritabanı | Güvenilir işlem (transaction) ve satır kilidi desteği: stok yarışını veritabanında çözebildik. |
| **PostGIS** | PostgreSQL'e coğrafi veri ekler | "Bana 3 km içindeki işletmeler" sorusunu `ST_DWithin` ve uzamsal indeksle hızlıca cevaplar. |
| **TypeORM** | Veritabanı tablolarını TypeScript sınıflarıyla tanımlar | Migration desteği. Kritik sorgularda ham SQL de yazabiliyoruz. |
| **Redis** | Bellekte çalışan anahtar–değer deposu | Bir anahtara süre (TTL) verilebiliyor; süre dolunca Redis bir olay yayınlıyor ve rezervasyon otomatik düşüyor. |
| **JWT** | Giriş yapan kullanıcıyı tanıyan imzalı anahtar | Sunucu, her istekte veritabanına oturum tablosu sormadan kimliği doğrulayabiliyor. |
| **Docker / docker-compose** | Veritabanı ve Redis'i tek komutla kurmak | Herkesin aynı sürümü kullanması için. **Not:** Elif'in bilgisayarında PostGIS ve Redis Docker konteynerlerinde (`docker run`) çalıştırıldı; `docker-compose.yml` dosyasının kendisi denenmedi. İmran'ın Mac'inde Docker yok. |
| **Swagger / OpenAPI** | API'nin otomatik belgesi | Mobil ve sunucu tarafı aynı "sözleşmeye" bakıyor; testler gerçek yanıtların belgeye uyduğunu kontrol ediyor. |
| **OpenStreetMap** (`flutter_map`) | Harita görüntüsü | Ücretsiz, API anahtarı gerekmiyor. |

### 4.3 Sunucunun klasör yapısı

```
backend/src/
├── main.ts, app.module.ts, uygulama.ts   # açılış, CORS, Swagger, statik dosyalar
├── common/        # saat dilimi (zaman.ts), telefon biçimi, enum'lar, yetki dekoratörleri
├── database/      # bağlantı ayarları, migration'lar, seed.ts, yonetici-yap.ts
├── redis/         # Redis bağlantıları
└── modules/
    ├── auth/          # SMS kodu, JWT, KimlikGuard, SMS sağlayıcıları
    ├── kullanici/     # profil, başvuru, bildirim ayarı, geçmiş
    ├── isletme/       # işletme başvurusu, aylık rapor
    ├── ilan/          # yakın ilanlar, ilan ekleme, kural motoru, fotoğraf
    ├── rezervasyon/   # ayırtma, iptal, teslim, süre takibi
    ├── degerlendirme/ # puan ve şikâyet
    ├── bildirim/      # FCM gönderimi
    └── yonetim/       # yönetici uç noktaları
```

Mobil yapı (`mobile/lib/`):
- `core/`: ayarlar ve tema.
- `data/`: API istemcileri, oturum, konum servisi.
- `models/`: veri sınıfları.
- `features/`: ekranlar (`harita`, `ilan`, `rezervasyon`, `profil`, `isletme`, `degerlendirme`).

---

## 5. Veri modeli

Tablolar `backend/src/modules/*/*.entity.ts` dosyalarında tanımlı ve migration'larla oluşturuluyor. Kimlikler (id) **UUID**'dir: tahmin edilemeyen, rastgele 128 bitlik bir kimlik.

### 5.1 İlişki şeması

```mermaid
erDiagram
    KULLANICI ||--o{ ISLETME : "sahibidir"
    KULLANICI ||--o{ REZERVASYON : "yapar"
    ISLETME ||--o{ ILAN : "verir"
    ILAN ||--o{ REZERVASYON : "ayırtılır"
    REZERVASYON ||--o| DEGERLENDIRME : "değerlendirilir"

    KULLANICI {
        uuid id PK
        string telefon UK
        enum rol
        enum dogrulama_durumu
        int ihlal_sayisi
        timestamptz askiya_alinma_bitis
        geography bildirim_konumu
    }
    ISLETME {
        uuid id PK
        uuid sahip_id FK
        geography konum
        time kapanis_saati
        bool onayli_mi
    }
    ILAN {
        uuid id PK
        uuid isletme_id FK
        enum kategori
        int toplam_adet
        int kalan_adet
        date son_tuketim_tarihi
        timestamptz teslim_bitis
    }
    REZERVASYON {
        uuid id PK
        uuid ilan_id FK
        uuid kullanici_id FK
        string qr_kodu UK
        enum durum
        timestamptz son_gecerlilik
    }
    DEGERLENDIRME {
        uuid id PK
        uuid rezervasyon_id FK
        int puan
        bool sikayet_mi
        timestamptz inceleme_zamani
    }
```

### 5.2 Tablolar ve alanlar

**`kullanici`**

| Alan | Tür | Açıklama |
|---|---|---|
| id | uuid | Birincil anahtar |
| ad_soyad | varchar(120) | |
| telefon | varchar(20), benzersiz | `+905…` biçimine çevrilerek saklanır |
| rol | enum | `alici` (varsayılan), `isletme`, `yonetici` |
| dogrulama_durumu | enum | `beklemede` (varsayılan), `onayli`, `reddedildi` |
| ihlal_sayisi | smallint | Gelinmeyen rezervasyon sayısı; 3 olunca 7 gün askı ve sıfırlanır |
| askiya_alinma_bitis | timestamptz, boş olabilir | Askının bittiği an |
| basvuru_kurumu, basvuru_ilce, basvuru_referans_no, basvuru_zamani | | İhtiyaç sahibi başvurusu (kurum: `gida_bankasi`, `belediye`, `sydv`, `muhtarlik`) |
| bildirim_acik, bildirim_tokeni | | Yeni ilan bildirimi ayarı ve cihaz anahtarı |
| bildirim_konumu | geography(Point) | KVKK için ~1 km'ye yuvarlanmış konum; yalnızca bildirim için |
| olusturulma_zamani | timestamptz | |

**`isletme`**

| Alan | Tür | Açıklama |
|---|---|---|
| id, sahip_id → kullanici | uuid | Bir kullanıcının birden çok işletmesi (şubesi) olabilir |
| ad, adres | | |
| tur | enum | `firin`, `market`, `pastane`, `manav` |
| konum | geography(Point, 4326), **GiST indeksli** | Yakınlık sorgusu bu alanla yapılır |
| kapanis_saati | time | Teslim bu saatten sonra bitemez |
| onayli_mi | boolean | Yönetici onaylamadan ilanı haritada çıkmaz |

**`ilan`**

| Alan | Tür | Açıklama |
|---|---|---|
| id, isletme_id → isletme | uuid | |
| urun_adi | varchar(120) | |
| kategori | enum | `unlu_mamul`, `kuru_pasta`, `paketli`, `meyve_sebze`, `sut_urunu` |
| toplam_adet, kalan_adet, kisi_basi_limit | int | Veritabanı kısıtı: `0 ≤ kalan_adet ≤ toplam_adet`, `kisi_basi_limit > 0` |
| son_tuketim_tarihi | date | |
| teslim_baslangic, teslim_bitis | timestamptz | Kısıt: başlangıç < bitiş |
| foto_url | text, boş olabilir | `/yuklemeler/…` |
| kaldirilma_zamani | timestamptz, boş olabilir | Yönetici kaldırdıysa dolu |
| uygunluk_beyani | boolean | "Ürün tüketime uygundur" beyanı |

**`rezervasyon`**

| Alan | Tür | Açıklama |
|---|---|---|
| id, ilan_id, kullanici_id | uuid | **(ilan_id, kullanici_id) benzersiz**: aynı ilana ikinci kez başvurulamaz |
| adet | int | Kısıt: > 0 |
| qr_kodu | varchar(64), benzersiz | 16 baytlık rastgele değer (`randomBytes`) |
| durum | enum | `bekliyor`, `teslim`, `iptal`, `suresi_doldu` |
| olusma_zamani, son_gecerlilik, teslim_zamani | timestamptz | `son_gecerlilik` = en fazla 60 dk sonra (ilanın teslim bitişi daha erkense o) |

**`degerlendirme`**

| Alan | Tür | Açıklama |
|---|---|---|
| id, rezervasyon_id (benzersiz) | uuid | Rezervasyon başına bir değerlendirme |
| puan | smallint | Kısıt: 1–5 |
| yorum | text | En fazla 500 karakter (sunucu kontrolü) |
| sikayet_mi | boolean | Şikâyet ayrı bir tablo değil; değerlendirmenin bir türü |
| inceleme_zamani | timestamptz | Yönetici "incelendi" deyince dolar |

**`sms_kodu`**: telefona gönderilen giriş kodları. Kodun kendisi değil, HMAC-SHA256 özeti saklanır. Ayrıca son geçerlilik, deneme sayısı ve kullanıldı bilgisi tutulur.

**Not:** İstekte "şikâyet" ayrı bir tablo gibi geçiyor; kodda ayrı tablo yok. Şikâyet, `degerlendirme` tablosunda `sikayet_mi = true` olan kayıttır.

### 5.3 Migration'lar

`backend/src/database/migrations/`:
- `Eklentiler`: PostGIS eklentisi.
- `IlkSema`: ilk tablolar.
- `SmsKodu`
- `IlanKaldirma`
- `IhtiyacSahibiBasvurusu`: Elif.
- `SikayetInceleme`
- `Bildirim`

Sunucu açılırken bekleyen migration'ları kendisi uygular (`DB_MIGRATION_CALISTIR=true`).

---

## 6. Önemli algoritmalar ve kurallar

### 6.1 Yakındaki ilanları bulma (PostGIS)

**Dosya:** `backend/src/modules/ilan/ilan.service.ts` (`YAKIN_ILANLAR_SQL`)

```sql
WITH ben AS (
  SELECT ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography AS nokta  -- $1 boylam, $2 enlem
)
SELECT i.id, i.urun_adi, ..., ROUND(ST_Distance(s.konum, ben.nokta))::int AS mesafe
FROM ilan i JOIN isletme s ON s.id = i.isletme_id CROSS JOIN ben
WHERE s.onayli_mi
  AND ST_DWithin(s.konum, ben.nokta, $3)          -- $3 yarıçap (metre)
  AND i.kalan_adet > 0
  AND i.kaldirilma_zamani IS NULL
  AND i.teslim_bitis > now() + make_interval(mins => $5)   -- en az 15 dk kalmış
  AND i.son_tuketim_tarihi >= (İstanbul'a göre bugün)
ORDER BY mesafe
LIMIT $4                                            -- 50
```

**Nasıl çalışır?**
- `ST_MakePoint(boylam, enlem)` kullanıcının konumunu bir noktaya çevirir. Sıra (x = boylam, y = enlem) önemlidir.
- `geography` türü, mesafeyi dünyanın eğriliğini hesaba katarak **metre** cinsinden verir.
- `ST_DWithin` "şu yarıçapın içinde mi?" sorusunu sorar ve `isletme.konum` üzerindeki **GiST uzamsal indeksini** kullanır. Böylece tüm işletmeler tek tek taranmaz.
- `ST_Distance` gerçek mesafeyi hesaplar; sonuçlar yakından uzağa sıralanır.
- Yalnızca onaylı işletmelerin, stoğu olan, kaldırılmamış, tarihi geçmemiş ve ayırtmaya yetecek süresi kalmış ilanları döner.

Mobil uygulama bu uca 3000 m yarıçap gönderir. Konum alınamazsa varsayılan konum Bağcılar'dır: `mobile/lib/data/ornek_veri.dart`, `LatLng(41.0390, 28.8567)`.

### 6.2 Atomik stok düşürme (yarış durumu)

**Dosya:** `backend/src/modules/rezervasyon/rezervasyon.service.ts` (`STOK_DUSUR_SQL`)

**Problem:** Stokta 1 ekmek varken iki kişi aynı anda "ayırt" derse, ikisi de "stok var" görüp ikisi de alabilir ve stok −1 olur. Buna **yarış durumu** (race condition) denir.

**Çözüm:** Kontrol ve düşürme **tek SQL sorgusunda** yapılır:

```sql
UPDATE ilan i
SET    kalan_adet = i.kalan_adet - $1
FROM   isletme s
WHERE  i.id = $2
  AND  s.id = i.isletme_id
  AND  s.onayli_mi
  AND  i.kalan_adet >= $1                          -- stok yetiyor mu?
  AND  i.kaldirilma_zamani IS NULL
  AND  i.son_tuketim_tarihi >= (İstanbul'a göre bugün)
  AND  i.teslim_bitis > now() + make_interval(mins => $3)
RETURNING i.kalan_adet
```

**Nasıl çalışır?**
- PostgreSQL güncellenen satırı kilitler. İkinci istek, kilit açılınca `WHERE` koşulunu **güncel stokla** yeniden değerlendirir.
- Stok yetmiyorsa 0 satır güncellenir ve kullanıcıya `409 Ürün tükendi` döner.
- Ek güvence olarak tabloda `CHECK (kalan_adet >= 0)` kısıtı var.
- Aynı işlem (transaction) içinde kullanıcı satırı da `pessimistic_write` ile kilitlenir. Böylece aynı kişinin eşzamanlı istekleri günlük limiti aşamaz.

**Kanıt:**
- `backend/scripts/yaris-testi.mjs` 10 alıcıyı stoğu 3 olan ilana aynı anda gönderir.
- Çıktı (`docs/gorseller/yaris-testi-cikti.txt`): 3 başarılı, 7 "tükendi", kalan stok 0.
- **Dikkat:** Bu bir betik; otomatik test paketinin (`npm test`) parçası değil.

### 6.3 Redis ile 60 dakikalık süre

**Dosyalar:** `rezervasyon.service.ts` (sayaç yazma), `rezervasyon-suresi.service.ts` (dinleme ve yedek tarama)

```ts
// Rezervasyon veritabanına kaydedildikten SONRA:
await this.redis.set(rezervasyonAnahtari(rezervasyon.id), rezervasyon.ilan_id, 'PX', kalanMs);
```

```ts
// Süresi dolan anahtar için Redis'in yayınladığı olayı dinle
const kanal = `__keyevent@0__:expired`;
this.abone.on('message', (_kanal, anahtar) => { /* suresiDoldu(id) */ });
// Yedek yol: dakikada bir veritabanını tara
setInterval(() => this.tara(), 60_000);   // durum='bekliyor' AND son_gecerlilik <= now()
```

**Nasıl çalışır?**
- **Birincil yol:**
  - Her rezervasyon için Redis'e `rezervasyon:<id>` anahtarı, kalan süre kadar TTL ile yazılır.
  - Süre dolunca Redis anahtarı siler ve `expired` olayı yayınlar (`notify-keyspace-events Ex` ayarı gerekir).
  - Sunucu bu olayı dinleyip rezervasyonu düşürür.
- **Yedek yol:** Redis olayları "ateşle ve unut" türündedir; sunucu o an kapalıysa olay kaybolur. Bu yüzden dakikada bir veritabanı da taranır. Sunucu açılırken de bir kez taranır.
- **Çift iade yok:**
  - Kapatma sorgusu yalnızca `durum = 'bekliyor'` olan kaydı değiştirir (`KAPAT_SQL`).
  - Redis olayı, tarama, kullanıcı iptali ve QR teslimi aynı anda gelse bile yalnızca biri kazanır.
  - Stok bir kez iade edilir.
- **Süre dolunca:**
  - Stok geri eklenir ve kullanıcıya ihlal yazılır (`IHLAL_SQL`).
  - 3. ihlalde 7 gün askı başlar ve sayaç sıfırlanır.

**Canlı deneme (2 Aralık 2026, Elif'in bilgisayarı, PostGIS ve Redis Docker'da):**
1. Onaylı bir alıcı ürün ayırttı; stok 12'den 11'e düştü.
2. Redis'te `rezervasyon:<id>` anahtarı ~60 dk TTL ile oluştu (`PTTL` 3596227 ms).
3. Anahtarın süresi `PEXPIRE` ile 3 saniyeye kısaltıldı.
4. Redis `expired` olayı geldi; sunucu günlüğü: "Süresi doldu (redis): <id>, stok iade edildi".
5. Rezervasyon `suresi_doldu` oldu, stok 12'ye döndü, alıcıya 1 ihlal yazıldı.

Günlükteki "(redis)" ifadesi, işi yedek taramanın değil Redis yolunun yaptığını gösteriyor. İmran'ın Mac'inde Redis yok; orada sunucu açılınca "Redis'e bağlanılamıyor; yedek tarama devrede" uyarısı çıkar ve yedek tarama çalışır.

### 6.4 Gıda güvenliği kuralları (kural motoru)

**Dosya:** `backend/src/modules/ilan/ilan.kurallari.ts`, fonksiyon `ilanKurallariniDenetle`.

Bu bir **saf fonksiyon**: veritabanına dokunmaz, aynı girdiye hep aynı sonucu verir. Bu yüzden tek başına test edilebiliyor (`ilan.kurallari.spec.ts`, 15 test). Tüm hatalar birlikte toplanıp listelenir; işletme hepsini aynı anda görür.

| Kural | Değer |
|---|---|
| Ürün adı | 2–120 karakter |
| Kategori | Yalnızca 5 kabul edilen kategori (çiğ et, kremalı tatlı, pişmiş yemek yok) |
| Adet | 1–500 |
| Kişi başı limit | En az 1, toplam adedi geçemez |
| Son tüketim tarihi | Zorunlu, geçmiş olamaz (İstanbul saatine göre) |
| Paketli ürün | Son tüketim bugün ya da yarın |
| Süt ürünü | Son tüketim **bugün** ve teslim en geç **2 saat** içinde (soğuk zincir) |
| Teslim aralığı | Başlangıç < bitiş; bitişe en az **15 dk**; en geç **12 saat** içinde bitmeli |
| Son tüketim günü | Teslim, son tüketim gününden sonraya uzanamaz |
| Kapanış saati | Teslim, işletmenin kapanış saatinden sonra bitemez (gece yarısından sonra kapanan işletmeler için özel durum var) |
| Beyan | "Ürün tüketime uygundur" kutusu zorunlu |

Kısa parça:

```ts
} else if (kategori === IlanKategori.SUT_URUNU && sonTarih !== bugun) {
  hatalar.push('Süt ürünlerinde son tüketim tarihi bugün olmalı');
}
...
if (govde.uygunluk_beyani !== true) {
  hatalar.push('"Ürün tüketime uygundur" beyanı zorunlu');
}
```

**Saat dilimi:** Tüm "bugün" ve "günlük" hesapları **İstanbul saatine** sabitlendi (`backend/src/common/zaman.ts`). Sunucu başka bir saat diliminde çalışsa bile gece yarısı sınırları kaymaz.

### 6.5 Kötüye kullanım limitleri

**Dosya:** `backend/src/modules/rezervasyon/rezervasyon.kurallari.ts`

```ts
export const REZERVASYON_KURALLARI = {
  gunlukLimit: 2,           // günde en fazla 2 rezervasyon (bekleyen + teslim alınan)
  ihlalAskiEsigi: 3,        // 3 kez gelmeme →
  askiSuresiGun: 7,         // 7 gün askı
  enAzTeslimSuresiDk: 15,   // teslimin bitmesine 15 dk'dan az kalan ilan ayırtılamaz
  taramaAraligiMs: 60_000,  // yedek tarama: dakikada bir
};
```

Rezervasyondan önce yapılan diğer kontroller:
- Yalnızca `alici` rolü rezervasyon yapabilir; hesap `onayli` olmalı ve askıda olmamalı.
- Aynı ilana ikinci rezervasyon yapılamaz. Hem sorgu hem veritabanındaki benzersizlik kısıtı bunu engeller.
- Adet, ilanın kişi başı limitini aşamaz.

**SMS kötüye kullanımı** (`backend/src/modules/auth/auth.service.ts`):
- Kod 5 dakika geçerli ve tek kullanımlıktır.
- En fazla 5 hatalı deneme yapılabilir.
- Aynı numaraya 60 saniyede bir, saatte en fazla 5 kod gönderilir.
- Kodun kendisi değil, özeti saklanır.

**Yetki yükseltme engeli:** Kullanıcı profilinde `rol`, `dogrulama_durumu` ve `telefon` alanlarını değiştiremez (testlerle doğrulandı).

---

## 7. API uç noktaları

Tüm adresler `/api` ile başlar. Canlı belge: `http://localhost:3000/api/docs` (Swagger). Dosya hâli: `docs/api/openapi.json`. Toplam **28 uç nokta** var.

"Giriş" sütunundaki ifadelerin anlamı:
- **Herkes:** giriş gerekmez.
- **Giriş yapmış:** geçerli bir JWT olmalı; rol fark etmez.
- **Alıcı / İşletme / Yönetici:** yalnızca o rol.

| Yöntem | Adres | Ne yapar? | Giriş |
|---|---|---|---|
| POST | /auth/sms | Telefona 6 haneli kod gönderir (60 sn'de bir, saatte 5) | Herkes |
| POST | /auth/sms/dogrula | Kodu doğrular; hesap yoksa alıcı hesabı açar; token döner | Herkes |
| GET | /kullanicilar/ben | Giriş yapan kullanıcının bilgisi | Giriş yapmış |
| PATCH | /kullanicilar/ben | Ad soyad güncelleme | Giriş yapmış |
| POST | /kullanicilar/ben/basvuru | İhtiyaç sahibi başvurusu | Giriş yapmış (alıcı dışındaki roller 409 alır) |
| PUT | /kullanicilar/ben/bildirim | Yeni ilan bildirimini aç/kapat | Giriş yapmış |
| GET | /kullanicilar/ben/rezervasyonlar | Sayfalı rezervasyon geçmişi | Giriş yapmış |
| POST | /isletmeler | İşletme başvurusu | Giriş yapmış |
| GET | /isletmeler/benim | Kullanıcının işletmeleri ve başvuru durumları | Giriş yapmış |
| GET | /isletmeler/benim/rapor | Aylık israf ve bağış raporu | İşletme |
| GET | /ilanlar/yakin | Konuma yakın ilanlar | Herkes |
| GET | /ilanlar/benim | İşletmenin kendi ilanları (durum, bekleyen, teslim) | İşletme |
| POST | /ilanlar | Yeni ilan (kural motorundan geçerse yayınlanır) | İşletme |
| POST | /ilanlar/{id}/fotograf | İlan fotoğrafı yükler | İşletme |
| GET | /rezervasyonlar/benim | Son 20 rezervasyon | Alıcı |
| POST | /rezervasyonlar | Ürün ayırtır | Alıcı |
| DELETE | /rezervasyonlar/{id} | İptal; stok iade, ihlal yok | Alıcı |
| POST | /rezervasyonlar/teslim | QR koduyla teslim | İşletme |
| POST | /rezervasyonlar/{id}/degerlendirme | Puan ya da şikâyet | Alıcı |
| GET | /yonetim/ozet | Panel özet sayıları | Yönetici |
| GET | /yonetim/kullanicilar | Kullanıcı listesi (arama, başvuru filtresi) | Yönetici |
| PATCH | /yonetim/kullanicilar/{id} | Onay / ret / askı / rol | Yönetici |
| GET | /yonetim/isletmeler | İşletmeler (önce onay bekleyenler) | Yönetici |
| PATCH | /yonetim/isletmeler/{id} | İşletme onayı (sahibi işletme rolüne geçer) | Yönetici |
| GET | /yonetim/ilanlar | İlan listesi | Yönetici |
| POST | /yonetim/ilanlar/{id}/kaldir | İlanı yayından kaldırır | Yönetici |
| GET | /yonetim/sikayetler | Şikâyetler | Yönetici |
| POST | /yonetim/sikayetler/{id}/incelendi | Şikâyeti kapatır | Yönetici |

**Kimlik bilgisi nasıl gönderilir?**
- Mobil uygulama `Authorization: Bearer <token>` başlığını gönderir.
- Geliştirme kolaylığı için `x-kullanici-id` başlığı da kabul edilir. Bu yalnızca `GELISTIRME_KIMLIK_BASLIGI=true` iken çalışır ve üretimde kapalı olmalıdır (testle doğrulandı).

**Statik adresler:**
- `/yonetim`: yönetim paneli.
- `/yuklemeler/...`: ilan fotoğrafları. `nosniff` başlığıyla sunulur; tarayıcı dosyayı tür tahmin edip çalıştırmaz.

---

## 8. Ekranlar

Tüm görseller `docs/gorseller/` klasöründe. Mobil ekranlar Flutter **web derlemesinden** (telefon boyutunda tarayıcı) gerçek sunucuya bağlıyken alındı.

### 8.1 Mobil: ihtiyaç sahibi

| Ekran | Görsel | Kod |
|---|---|---|
| Harita ve yakın ürün listesi | `uygulama-1-harita.png` | `features/harita/harita_ekrani.dart` |
| Ürün detayı, adet seçimi, "Ayırt" | `uygulama-2-urun-detayi.png` | `features/ilan/ilan_detay_ekrani.dart` |
| QR teslim kodu ve 60 dk geri sayım | `uygulama-3-qr-teslim.png` | `features/rezervasyon/qr_ekrani.dart` |
| Rezervasyonlarım | `uygulama-4-rezervasyonlarim.png` | `features/rezervasyon/rezervasyonlarim_ekrani.dart` |
| Günlük limit uyarısı (3. ayırtma reddedildi) | `uygulama-5-gunluk-limit.png` | |
| Değerlendirme (yıldız + yorum) | `uygulama-11-degerlendirme.png` | `features/degerlendirme/degerlendirme_ekrani.dart` |
| Profil, SMS ile giriş, başvuru formu | **Ekran görüntüsü yok** [DOLDURULACAK: istenirse alınabilir] | `features/profil/` (Elif) |

### 8.2 Mobil: işletme

| Ekran | Görsel | Kod |
|---|---|---|
| Yeni ilan formu | `uygulama-6-isletme-ilan-ekle.png` | `features/isletme/ilan_ekle_ekrani.dart` |
| Kural motoru reddetti (hata listesi) | `uygulama-7-kural-motoru-reddetti.png` | |
| Düzeltilince yayınlandı | `uygulama-8-yayinlandi.png` | |
| İşletme paneli: aylık rapor + ilanlarım | `uygulama-9-isletme-paneli.png` | `features/isletme/isletme_paneli_ekrani.dart` |
| QR okut: teslim kaydedildi | `uygulama-10-qr-ile-teslim.png` | `features/isletme/qr_okut_ekrani.dart` |

Not: `uygulama-6/7/8` görselleri, ilan fotoğrafı özelliği eklenmeden **önce** alındı. Güncel formda fotoğraf düğmeleri de var.

### 8.3 Yönetim paneli (web)

| Ekran | Görsel |
|---|---|
| İlanlar sekmesi | `yonetim-paneli-ilanlar.png` |
| Onay bekleyenler, kullanıcılar, işletmeler, şikâyetler sekmeleri | Depoda ekran görüntüsü yok; canlı demoda gösterilebilir |

### 8.4 Diğer görseller

- `api-yakin-ilanlar.png`: API yanıtı.
- `github-depo.png`, `github-commitler.png`: GitHub deposu ve commit geçmişi.
- `yaris-testi-cikti.txt`: yarış testi çıktısı.

---

## 9. Testler

### 9.1 Sunucu: 143 test, 14 dosya, hepsi geçiyor (son çalıştırma: 2 Aralık 2026, Docker'daki PostGIS + Redis ile)

**Test türleri:**
- **Birim testi:** tek bir fonksiyonu veritabanı olmadan dener.
- **Uçtan uca (e2e) test:** sunucuyu gerçekten başlatıp ayrı bir test veritabanına (`gunsonu_test`) HTTP istekleri gönderir.

| Dosya | Tür | Test | Neyi kontrol ediyor? |
|---|---|---|---|
| `src/modules/ilan/ilan.kurallari.spec.ts` | Birim | 15 | Kural motoru: tarih, kategori, beyan, limit, soğuk zincir, 15 dk, 12 saat, kapanış saati (gece yarısı durumları dahil) |
| `src/modules/kullanici/basvuru.kurallari.spec.ts` | Birim | 18 | Başvuru formu doğrulama, fazladan alan (belge) reddi, kimin başvurabileceği |
| `src/common/telefon.spec.ts` | Birim | 10 | Farklı telefon yazımlarının `+90…` biçimine çevrilmesi |
| `src/modules/auth/sms-saglayici.spec.ts` | Birim | 4 | Netgsm isteği ve hata kodları |
| `src/modules/bildirim/bildirim-saglayici.spec.ts` | Birim | 1 | FCM: imzalı JWT ile erişim anahtarı alma, gönderim |
| `src/uygulama.spec.ts` | Birim | 3 | CORS ayarı |
| `test/kimlik.e2e-spec.ts` | E2E | 14 | SMS kodu (60 sn, 5 hata, tek kullanım, süre), JWT, rol kontrolü, geliştirme başlığı |
| `test/profil.e2e-spec.ts` | E2E | 24 | Profil güncelleme, yetki yükseltme engeli, başvuru, rezervasyon geçmişi |
| `test/yonetim.e2e-spec.ts` | E2E | 19 | Yönetici yetkisi, onay/ret/askı, işletme onayı, ilan kaldırma |
| `test/degerlendirme.e2e-spec.ts` | E2E | 13 | Puan/şikâyet kuralları, 7 gün, rapora yansıma |
| `test/isletme.e2e-spec.ts` | E2E | 9 | İlanlarım ve aylık rapor |
| `test/fotograf.e2e-spec.ts` | E2E | 5 | Fotoğraf yükleme, sahte dosya reddi, 5 MB sınırı |
| `test/bildirim.e2e-spec.ts` | E2E | 5 | Konumun ~1 km'ye yuvarlanması, kime bildirim gideceği |
| `test/api-sozlesmesi.e2e-spec.ts` | E2E | 3 | Gerçek yanıtların Swagger belgesiyle aynı alanlara sahip olması |

**Test paketinde olmayanlar:**
- Atomik stok düşürme otomatik testte değil; ayrı betikle (`backend/scripts/yaris-testi.mjs`) gösteriliyor.
- Redis süre olayı yolu otomatik test paketinde yok; 2 Aralık 2026'da elle canlı denendi ve çalıştı (bölüm 6.3).

**Çalıştırma** (PostgreSQL açık olmalı):

```bash
createdb gunsonu_test          # yalnızca ilk sefer
cd backend
set -a; . ./.env.example; set +a
export DB_USER=imranozev DB_PASSWORD=   # kendi PostgreSQL kullanıcınız
npm test
```

Yarış testi için sunucu açıkken: `node scripts/yaris-testi.mjs`

### 9.2 Mobil: 18 test, 5 dosya, hepsi geçiyor (son çalıştırma: 2 Aralık 2026, Flutter 3.50.1)

| Dosya | Test | Neyi kontrol ediyor? |
|---|---|---|
| `test/giris_test.dart` | 7 | Telefon biçimi, kod gönderme/doğrulama, oturumun cihazda saklanması, giriş sonrası profil |
| `test/isletme_test.dart` | 5 | İlan ekleme + fotoğraf yükleme isteği, QR teslim hatası, işletme paneli, elle QR girişi, şikâyet ekranı |
| `test/basvuru_test.dart` | 3 | Kimin başvurabileceği, başvuru isteği, form → "inceleniyor" durumu |
| `test/ilan_api_test.dart` | 2 | Yakın ilan isteği ve yanıtın çözülmesi, sunucu hatası |
| `test/widget_test.dart` | 1 | Adet seçimi kişi başı limiti aşamaz |

Mobil testler gerçek sunucu yerine sahte HTTP istemcisi (`MockClient`) kullanır.

**Çalıştırma:**

```bash
cd mobile
~/development/flutter-3.35/bin/flutter test
```

---

## 10. Projeyi nasıl yönettik ve birlikte nasıl çalıştık?

### 10.1 Araçlar

- **GitHub deposu:** `github.com/imranozev/GunSonu`.
  - `main` dalı korumalı: doğrudan gönderim yapılamaz, her değişiklik bir **çekme isteğiyle (PR)** girer. Onay sayısı 0; zorla gönderim ve dal silme kapalı.
  - Toplam **22 PR** birleştirildi (#1–#22).
- **Notion görev panosu:** İlk sunumun 16. slaytında anlatıldı. Pano "Proje 2 – Ders Uygulaması" sayfasında; sütunlar Yapılacak / Devam ediyor / Tamamlandı; roller İş Analisti, Yazılım Mimarı, Arayüz Tasarımcısı, Backend, Proje Yöneticisi. [DOLDURULACAK: panonun güncel durumu, son güncelleme tarihi, ekran görüntüsü]
- **Yapay zekâ asistanı (Claude Code):**
  - Geliştirmede Claude Code'u kullandık. Kodun, testlerin ve dokümanların büyük kısmı bu asistanla birlikte yazıldı; biz yönlendirdik, gözden geçirdik ve çalıştırarak denedik.
  - Git geçmişinde **28 commit** "Co-Authored-By: Claude" satırı taşıyor.
  - Projeye `CLAUDE.md` adında bir kural dosyası ekledik: her görev sonunda commit, push ve PR; `.env` ve şifreler asla gönderilmez.
  - Hoca sorarsa açıkça söyleyelim (bölüm 14, soru 19).

### 10.2 Görev dağılımı

İlk sunumdaki plana göre:
- **Elif Selay Yener:** mobil uygulama, arayüz tasarımı, kullanıcı testleri.
- **İmran Özev:** sunucu, veritabanı, konum servisi, yönetim paneli.

**Git geçmişine göre gerçekte:**
- Elif'in adıyla **4 commit** var:
  - İlk commit (depo açılışı).
  - Mobil profil ekranı ve SMS ile giriş.
  - Mobil ihtiyaç sahibi başvuru formu.
  - Sunucuda başvuru uç noktası (`POST /kullanicilar/ben/basvuru`).
- İmran'ın adıyla **25 commit** var (birleştirme commit'leri hariç).
- Projenin sonuna doğru zaman kısıtı nedeniyle, Elif'e ait kalan mobil işler de İmran'ın hesabından Claude Code ile tamamlandı: işletme paneli, QR okutma, fotoğraf, değerlendirme (PR #18).
- Elif'in git dışındaki katkıları: ekran tasarımları, ilk sunumun hazırlığı ve Notion görev panosu.

### 10.3 Zaman çizelgesi (commit tarihlerinden)

| Tarih | Ne yapıldı? |
|---|---|
| Ekim 2026 | İlk sunum (v3): problem, çözüm, mimari, plan |
| 30 Ekim 2026 | Depo açıldı. Proje iskeleti (NestJS + Flutter), PostGIS yakın ilan sorgusu ve harita, atomik stok düşürme ve Redis TTL |
| 29 Kasım 2026 | Kural motoru ve ilan ekleme, mobil rezervasyon/QR/ilan ekleme ekranları, dokümanlar. PR #1 gıda güvenliği (15 dk), #2 İstanbul saat dilimi, #3 CLAUDE.md, #5 migration'lar, #6 SMS + JWT girişi, #7 Swagger, #8 profil, #9 yönetim paneli |
| 30 Kasım 2026 | #4 Elif: mobil profil, giriş, başvuru. #10 Elif: başvuru uç noktası. #11 başvuru onay kuralı, #12 işletme araçları (kapanış, ilanlarım, rapor), #13 değerlendirme ve şikâyet, #14 CORS, #15 Flutter 3.35 uyumu, #16 ilan fotoğrafı, #17 FCM ve Netgsm altyapısı, #18 mobil işletme paneli/QR/değerlendirme, #19 son dokümanlar |

**Dürüst not:** Commit'ler üç güne toplanmış görünüyor (30 Ekim, 29–30 Kasım). Arada yapılan tasarım ve planlama işleri Notion'da tutuldu, depoda görünmüyor. [DOLDURULACAK: 30 Ekim – 29 Kasım arası neler yapıldı?]

---

## 11. Projeyi çalıştırma ve demo hazırlığı

### 11.1 Gerekenler

- **Node.js** ve **npm**.
- **PostgreSQL 16 + PostGIS.** Biz macOS'ta Postgres.app kullandık; veritabanı `gunsonu_dev`.
- **Flutter 3.35.7:** `~/development/flutter-3.35/bin/flutter`. Not: macOS 13'te daha yeni Flutter sürümleri çalışmıyor.
- **Redis isteğe bağlı.** Yoksa yedek tarama çalışır.
- **Alternatif:** Docker kuruluysa PostGIS ve Redis konteynerlerde açılabilir. Elif'in Windows bilgisayarında `docker run` ile böyle çalıştırıldı ve denendi. `docker compose up -d` (`docker-compose.yml`) yolunun kendisi denenmedi. İmran'ın Mac'inde Docker yok.

### 11.2 İlk kurulum (bir kez)

```bash
cd ~/Desktop/GunSonu/backend
npm install
createdb gunsonu_dev                         # Postgres.app açıkken
cd ../mobile && ~/development/flutter-3.35/bin/flutter pub get
```

### 11.3 Her çalıştırmada

**1. terminal (sunucu):**

```bash
cd ~/Desktop/GunSonu/backend
set -a; . ./.env.example; set +a
export DB_USER=imranozev DB_PASSWORD= DB_NAME=gunsonu_dev
npm run seed          # deneme verilerini SIFIRDAN kurar
npm run start:dev     # "Nest application successfully started" görünmeli
```

**2. terminal (mobil, tarayıcıda):**

```bash
cd ~/Desktop/GunSonu/mobile
~/development/flutter-3.35/bin/flutter run -d chrome
```

**Yönetim paneli:** `http://localhost:3000/yonetim`
**API belgesi:** `http://localhost:3000/api/docs`

### 11.4 Deneme hesapları (`npm run seed` ile oluşur)

Giriş kodu hepsi için `123456`. Bunun nedeni `.env.example`'daki `SMS_SAHTE_KOD=123456` ayarı.

| Rol | Telefon | Not |
|---|---|---|
| İşletme sahibi | 0555 000 00 00 | Yener Fırını, Mahalle Pastanesi, Köşe Market (Bağcılar), Kadıköy Fırını ve onaysız bir fırın |
| İhtiyaç sahibi (onaylı) | 0555 000 00 01 … 0555 000 00 10 | 10 alıcı: "Alıcı 1" … "Alıcı 10" |
| Yönetici | 0555 000 00 99 | "Kurum Görevlisi" |

Seed'in oluşturduğu ilanlar:
- Günlük Ekmek, Simit, Poğaça, Yoğurt, Kepekli Ekmek.
- Gösterim amaçlı: uzak ilan (Kadıköy), onaysız işletme ilanı, teslim süresi geçmiş ilan, tükenmiş ilan.

### 11.5 Demo öncesi kontrol listesi (sunumdan ~30 dk önce)

1. Postgres.app açık mı?
2. Sunucuyu `Ctrl+C` ile durdurun, sonra `npm run seed` ve `npm run start:dev` çalıştırın.
   - Seed ilanların teslim bitişini **çalıştırıldığı andan 3 saat sonraya** koyar (Yoğurt için 2 saat).
   - Seed'i çok erken çalıştırırsanız ürünler haritadan düşer.
3. Mobil uygulamayı açın. Tarayıcının **konum iznini kapatın** ve sayfayı yenileyin.
   - Uygulama "Konum alınamadı, varsayılan bölge gösteriliyor" der ve haritayı Bağcılar'da açar. Ürünler orada.
   - Konum açık kalırsa okulun konumu kullanılır ve 3 km içinde ürün çıkmaz.
4. Yönetim panelini ayrı sekmede açıp yönetici olarak giriş yapın.
5. Aynı telefona 60 saniye içinde ikinci kod istenemez. Girişleri önceden yapın.
6. Demoda ürün ekleyecekseniz saate dikkat edin: Yener Fırını 21:00'de kapanıyor (bölüm 13.1'deki uyarı).
7. İnternet yoksa harita karoları (OpenStreetMap) yüklenmez; ürün listesi yine görünür. Yedek olarak sunumdaki ekran görüntüleri hazır.

---

## 12. Eksikler, bilinen sorunlar ve gelecek planı

### 12.1 Eksikler (kod yok ya da hesap bekliyor)

| Eksik | Neden | Ne gerekiyor? |
|---|---|---|
| Gerçek SMS | Netgsm hesabı yok | Hesap açılıp `NETGSM_KULLANICI/SIFRE/BASLIK` `.env`'e yazılır, `SMS_SAGLAYICI=netgsm` yapılır |
| Anlık bildirim | Firebase projesi yok | Firebase projesi, mobilde `firebase_messaging` paketi ve bildirim ayar ekranı, sunucuda `FCM_HIZMET_HESABI` |
| Android/iOS'ta çalıştırma | Cihazda denenmedi | Android Studio / Xcode ile derleme; kamera ve konum izinleri gerçek cihazda denenmeli |
| Bulut yayını | Yapılmadı | Sunucu, PostgreSQL+PostGIS ve Redis için barındırma |
| Mobilde işletme başvurusu ve bildirim ayarı ekranları | Yapılmadı | API hazır, ekran yok |
| Kuralları panelden değiştirme | Değerler kodda sabit | Ayar tablosu + panel ekranı |
| Onayın dönemsel yenilenmesi, rozet, işletmenin alıcıyı değerlendirmesi | Yapılmadı | — |
| Pilot uygulama | Yapılmadı | [DOLDURULACAK] |

### 12.2 Bilinen sorunlar ve sınırlar

- **Redis olay yolu** Elif'in bilgisayarında Docker ile canlı denendi ve çalıştı. İmran'ın Mac'inde Redis yok; orada yedek tarama dakikada bir çalıştığı için süresi dolan rezervasyon en fazla ~1 dakika gecikmeyle düşer.
- **Web'de kamera:** QR okut ekranında tarayıcıda kamera açılmayabilir. Bu durumda "Kamera açılamadı" yazar ve kod elle girilir.
- **Gerçek QR okutma** (telefon kamerasıyla) denenmedi.
- **Fotoğraflar sunucunun diskinde** saklanıyor (`backend/yuklemeler/`); birden çok sunucuya ölçeklenirse ortak depolama gerekir.
- **Mobilde harita yarıçapı 3 km sabit.**
- **Testler:** Atomik stok düşürme otomatik test paketinde değil (betikle gösteriliyor). Jest testler bittikten sonra "did not exit" uyarısı veriyor; sonuçları etkilemiyor.
- **Geliştirme ayarları:** `x-kullanici-id` başlığı ve sahte SMS kodu yalnızca geliştirme içindir. Üretimde `GELISTIRME_KIMLIK_BASLIGI` kapatılmalı ve güçlü bir `JWT_SECRET` verilmelidir.

### 12.3 Gelecek planı

1. Android cihazda deneme.
2. Netgsm ve Firebase hesaplarının bağlanması.
3. Bulut yayını.
4. Pilot: 1 mahalle, 5–10 işletme.
5. Pilot verisine göre limitlerin yönetim panelinden ayarlanabilir yapılması.
6. Bir gıda bankası ya da belediye ile ortaklık. Gıda bankacılığı vergi teşviki için bağışın dernek/vakıf aracılığıyla yapılması gerekiyor (ilk sunum, 14. slayt).

---

## 13. Perşembe sunum planı

**Sunum dosyası:** `docs/GunSonu_Sunum.pdf` (`.html` kaynağı da var).
Slaytların sol üstünde konuşmacının adı yazıyor. Aşağıdaki dağılım sunum dosyasından alındı.

| # | Slayt | Konuşmacı | Süre |
|---|---|---|---|
| — | Kapak | Elif | [DOLDURULACAK] |
| 01 | Problem: her akşam yenebilecek yiyecek çöpe gidiyor | Elif | |
| 02 | Çözüm: kalan ürün ile ihtiyacı aynı haritada buluşturmak | Elif | |
| 03 | Kurallar: güvenli ürün, doğru kişiye | Elif | |
| 04 | Sistem: uygulama nasıl çalışıyor? | İmran | |
| 05 | Kod yapısı: klasörler ve veritabanı | İmran | |
| 06 | Konum: bana en yakın ürünler | İmran | |
| 07 | Aynı anda iki istek: son ekmek | İmran | |
| 08 | Süre: ayırtan kişi gelmezse | İmran | |
| 09 | Kural motoru | İmran | |
| 10 | Çalışan sunucudan görüntüler | İmran | |
| — | **CANLI DEMO** (aşağıda) | İkisi | ~5 dk [DOLDURULACAK] |
| 11 | Uygulama: ihtiyaç sahibi tarafı | Elif | |
| 12 | Fırın tarafı: kurallar uygulamada | Elif | |
| 13 | Teslim ve geri bildirim | Elif | |
| 14 | Mobil: harita ekranı nasıl çalışıyor? | Elif | |
| 15 | Proje durumu | İmran | |
| 16 | Benzer uygulamalar, farkımız | Elif | |
| 17 | Beklenen etki | Elif | |
| — | Sonuç, teşekkürler | Elif | |

[DOLDURULACAK: toplam sunum süresi; demonun yeri slayt 10'dan sonra mı, en sonda mı?]

### 13.1 Canlı demo senaryosu (~5 dakika)

**Hazırlık:**
- Bölüm 11.5'teki kontrol listesi yapılmış olmalı.
- Ekranda iki sekme açık:
  - **Sekme A:** mobil uygulama (`flutter run -d chrome`), telefon görünümü için pencere daraltılmış.
  - **Sekme B:** yönetim paneli (`/yonetim`), yönetici girişi yapılmış.
- Sunumu ikimiz bölüşerek anlatıyoruz. Demoda klavyede kimin olacağına birlikte karar vereceğiz.

| Adım | Kim tıklar? | Ne yapılır? | Ne söylenir? |
|---|---|---|---|
| 0 | Birlikte karar verilecek | Demodan önce: Profil, **0555 000 00 01** ile giriş (kod 123456) | Onaylı ihtiyaç sahibi "Alıcı 1" olarak girilmiş olur |
| 1 | | Sekme A, Harita | "Konuma 3 km içindeki ürünler, yakından uzağa. Bu liste PostGIS sorgusundan geliyor." |
| 2 | | "Günlük Ekmek"e tıkla, adet 2, **Ayırt** | "Stok tek sorguda düştü; QR kodu ve 60 dk geri sayım başladı." |
| 3 | | Tekrar ayırtmayı dene (aynı ilan ya da 3. ilan) | "Aynı ilana ikinci kez ya da günde 2'den fazla ayırtılamaz." |
| 4 | | Profil, çıkış, **0555 000 00 00** ile giriş (kod 123456) | "Şimdi fırın sahibiyiz." |
| 5 | | **İşletme paneli**: rapor kartı ve ilanlarım | "Bu ay bağışlanan ürün, kurtarma oranı, ortalama puan." |
| 6 | | **Ürün ekle**: kategori "Süt ürünü", tarih "Yarın", **Yayınla** | Kural motoru hata listesini gösterir: "Süt ürünü bugün olmalı…" |
| 7 | | Kategoriyi "Unlu mamul" yap, tarihi "Bugün" yap, **Yayınla** | "Kurallara uyunca yayınlandı." (Saat uyarısı aşağıda) |
| 8 | | **QR okut**: kamera yerine kodu elle gir | [DOLDURULACAK: kod nasıl alınacak? Kolay yol aşağıda] |
| 9 | | Sekme B, yönetim paneli: Onay bekleyenler, Şikâyetler, İlanlar → bir ilanı **Kaldır** | "Kurum onayı ve denetim web panelinden." |

**QR adımı için not:**
- Alıcının QR ekranı kodu yalnızca karekod olarak gösteriyor, metin olarak yazmıyor (`qr_ekrani.dart`).
- Web'de kamera da açılmadığı için bu adımı canlı yapmak zor. **Önerimiz:** QR teslimini slayt 13'teki gerçek ekran görüntüsüyle anlatmak.

**Ürün ekleme saati uyarısı:**
- Yeni ilan, işletme sahibinin ilk onaylı işletmesine eklenir: Yener Fırını, kapanış 21:00 (`ilan.service.ts`).
- Formdaki varsayılan teslim aralığı "şu anki saat:00 – 2 saat sonrası:00".
- Demo **20:00'den sonra** yapılırsa teslim bitişi 21:00'i geçer ve kural motoru "kapanış saatinden sonra bitemez" der. O durumda bitiş saatini 21:00 ya da öncesine çekin.

**Demo bozulursa:** Slayt 11–13'teki gerçek ekran görüntüleriyle devam edin.

---

## 14. Hocanın sorabileceği 20 soru ve cevapları

**Teknik**

1. **Aynı anda iki kişi son ürünü isterse ne olur?**
   Kontrol ve düşürme tek bir `UPDATE … WHERE kalan_adet >= adet` sorgusunda yapılıyor. PostgreSQL satırı kilitliyor; ikinci istek güncel stoğu görüyor ve 0 satır güncellendiği için "tükendi" alıyor. Ayrıca veritabanında `kalan_adet >= 0` kısıtı var. 10 eşzamanlı istekle denedik: stok 3 iken 3 kişi aldı, 7 kişi reddedildi, stok 0 kaldı.

2. **Yakındaki işletmeleri nasıl buluyorsunuz? Tüm tabloyu mu tarıyorsunuz?**
   Hayır. PostGIS'in `ST_DWithin` fonksiyonu `geography` türündeki konum alanında GiST uzamsal indeksini kullanıyor. Mesafe `ST_Distance` ile metre cinsinden hesaplanıp yakından uzağa sıralanıyor. En fazla 50 sonuç dönüyor.

3. **Redis neden var? Redis çökerse ne olur?**
   Redis, rezervasyonun 60 dakikalık süresini anahtar TTL'i ile tutuyor; süre dolunca Redis'in yayınladığı olayla rezervasyon düşüyor. Redis olayları kaybolabileceği için dakikada bir veritabanını tarayan yedek bir mekanizma da var. Redis kapalıyken sistem çalışmaya devam ediyor. Redis yolunu 2 Aralık'ta Docker'daki Redis ile canlı denedik: anahtarın süresi dolunca rezervasyon düştü, stok geri geldi, alıcıya ihlal yazıldı.

4. **Bir rezervasyon hem süresi dolarken hem teslim edilirse stok iki kez iade olur mu?**
   Hayır. Tüm kapatma işlemleri yalnızca `durum = 'bekliyor'` olan kaydı değiştiriyor. İlk gelen kazanıyor, diğerleri 0 satır etkiliyor.

5. **Kimlik doğrulama nasıl çalışıyor? Şifre var mı?**
   Şifre yok; telefona 6 haneli kod gönderiliyor. Kod 5 dakika geçerli, tek kullanımlık, en fazla 5 hatalı deneme hakkı var. Aynı numaraya 60 saniyede bir, saatte en fazla 5 kod gönderiliyor. Veritabanında kodun kendisi değil, HMAC özeti saklanıyor. Doğrulanınca 7 gün geçerli bir JWT veriliyor ve her istekte rol kontrol ediliyor.

6. **Şu an gerçek SMS gidiyor mu?**
   Hayır. "Sahte" sağlayıcı kodu sunucu günlüğüne yazıyor; geliştirmede kod sabit `123456`. Netgsm bağlantısı yazıldı ve test edildi; hesap bilgileri girilince ayar değiştirilerek açılıyor.

7. **Neden NestJS ve Flutter?**
   NestJS modüler yapısı, hazır doğrulama, yetki ve Swagger desteği nedeniyle seçildi; TypeScript tür hatalarını erken yakalıyor. Flutter tek kodla Android, iOS ve web veriyor. Web derlemesi sayesinde uygulamayı telefona kurmadan uçtan uca deneyebildik.

8. **Veritabanı şeması nasıl yönetiliyor?**
   TypeORM migration'larıyla. Otomatik senkronizasyon kapalı. Her şema değişikliği numaralı bir migration dosyası; sunucu açılırken bekleyenleri uyguluyor. Şu an 7 migration var.

9. **Nasıl test ettiniz?**
   Sunucuda 143 test var: birim testleri ve ayrı bir test veritabanında çalışan uçtan uca testler. Mobilde 18 test var. Bir test de API'nin gerçek yanıtlarını Swagger belgesiyle karşılaştırıyor. Yarış durumu ayrı bir betikle gösterildi.

10. **Uygulama gerçek telefonda çalışıyor mu?**
    Kod Android ve iOS için hazır; kamera ve galeri izinleri eklendi. Ancak henüz gerçek cihazda çalıştırmadık. Tüm akışı Flutter'ın web derlemesinde, gerçek sunucuya bağlanarak denedik.

11. **Saat dilimi neden önemli?**
    "Bugün", "günlük limit" ve "son tüketim tarihi" gece yarısına bağlı. Sunucu UTC'de çalışırsa Türkiye'de gece 00:00–03:00 arası yanlış güne sayılırdı. Tüm bu hesapları İstanbul saatine sabitledik.

**Tasarım**

12. **Bozuk ürün dağıtılmasını nasıl önlüyorsunuz?**
    - Kural motoru tarihi geçmiş ürünü ve kabul edilmeyen kategorileri (çiğ et, kremalı tatlı, pişmiş yemek) reddediyor.
    - Süt ürününde son tüketim bugün olmalı ve teslim en geç 2 saat içinde bitmeli.
    - Paketli üründe son tüketim bugün ya da yarın olmalı.
    - Teslim, son tüketim gününü ve kapanış saatini aşamaz.
    - İşletmenin "tüketime uygundur" beyanı zorunlu.
    - Alıcı şikâyet edebiliyor; yönetici ilanı kaldırabiliyor.

13. **Biri ürünleri toplayıp satarsa?**
    - Hesap ancak kurum onayıyla rezervasyon yapabiliyor.
    - Günde en fazla 2 rezervasyon, ilan başına kişi başı limit var, aynı ilana ikinci kez başvurulamıyor.
    - 3 kez gelmeyen kullanıcı 7 gün askıya alınıyor.
    - Yönetici de kullanıcıyı askıya alabiliyor.

14. **Gelmeyen kişi yüzünden ürün boşa mı gidiyor?**
    Hayır. Süre dolunca stok otomatik geri ekleniyor ve ürün haritada tekrar görünüyor. Kullanıcı vazgeçerse iptal edebiliyor; bu durumda ceza yazılmıyor. Teslimine 15 dakikadan az kalan ilan zaten ayırtılamıyor.

15. **İlk sunumdan neler değişti?**
    - Yönetim paneli React yerine sade HTML/JS ile yapıldı; ayrı kurulum gerektirmiyor.
    - Harita için OpenStreetMap kullandık.
    - 15 dakika kuralı ve kapanış saati kuralı sonradan eklendi.
    - SMS ve bildirim altyapısı yazıldı ama hesaplar bağlanmadı.
    - Bulut yayını ve pilot yapılmadı.
    - Değerlendirmeyi yalnızca alıcı yapıyor.

16. **Too Good To Go'dan farkınız ne?**
    Too Good To Go kalan ürünü indirimli satıyor ve herkese açık. GünSonu ücretsiz ve yalnızca kurum onaylı ihtiyaç sahiplerine yönelik. Gıda bankalarından farkı da depo ve toplama gerektirmemesi: ürün aynı akşam, en yakındaki kişiye gidiyor.

**Yasal ve etik**

17. **KVKK açısından hangi verileri topluyorsunuz?**
    - Telefon, ad soyad ve başvuru için yönlendiren kurum, ilçe ve isteğe bağlı referans no. Kimlik ya da gelir belgesi istenmiyor; bunun gibi fazladan alanlar sunucu tarafından reddediliyor.
    - Başvuruda aydınlatma onayı zorunlu.
    - Bildirim için saklanan konum ~1 km'ye yuvarlanıyor; bildirim kapatılınca siliniyor.
    - Aydınlatma metninin tam hâlini henüz yazmadık.

18. **İhtiyaç sahibi damgalanmaz mı?**
    İşletme QR kodunu okuttuğunda alıcının adını görmüyor; yalnızca "2 × Günlük Ekmek" görüyor. Şikâyetlerde de işletmeye alıcının adı gösterilmiyor.

19. **Yapay zekâ kullandınız mı? Kodu siz mi yazdınız?**
    [Önerilen dürüst cevap, birlikte netleştirelim] Evet, geliştirmede Claude Code adlı yapay zekâ asistanını kullandık ve bunu git geçmişinde açıkça işaretledik. Mimariyi, kuralları ve gereksinimleri biz belirledik; asistana adım adım yaptırdık, her değişikliği PR olarak gözden geçirip testlerle doğruladık. Kodun nasıl çalıştığını anlatabiliyoruz; bu belge de bunun için hazırlandı. [DOLDURULACAK: dersin yapay zekâ kullanım kuralı varsa ona göre ifade]

20. **Gıda bağışında yasal sorumluluk kimde?**
    İlk sunumda gıda bankacılığı teşvikinden söz ettik: 5035 sayılı Kanun, GVK md. 40, KVK md. 10, KDV Kanunu md. 17/2-b. Bu teşvik bağışın dernek ya da vakıf aracılığıyla yapılmasına bağlı. Bu yüzden platformu bir gıda bankası ya da belediyeyle birlikte işletmeyi öneriyoruz. Sistemde işletme her ilanda "tüketime uygundur" beyanı veriyor. Bozuk ürün durumunda hukuki sorumluluğun kime ait olduğunu ayrıntılı incelemedik. [DOLDURULACAK: hukuki sorumluluk araştırılacak; şu an bilinmiyor]

---

## 15. Terimler sözlüğü

| Terim | Açıklama |
|---|---|
| **API** | Uygulamaların birbiriyle konuşma kuralları. Bizde mobil uygulama sunucuya "yakındaki ilanları ver" gibi istekleri API üzerinden gönderir. |
| **REST / uç nokta** | HTTP yöntemleri (GET, POST, PATCH, PUT, DELETE) ve adreslerle düzenlenen API türü. Her "yöntem + adres" ikilisi bir uç noktadır. |
| **JSON** | Sunucuyla uygulama arasında gidip gelen, `{"ad": "değer"}` biçimindeki metin veri biçimi. |
| **JWT (JSON Web Token)** | Sunucunun girişten sonra verdiği imzalı anahtar. Uygulama her istekte gönderir; sunucu imzaya bakarak kim olduğunu anlar. |
| **Bearer token** | JWT'nin istekte `Authorization: Bearer …` başlığıyla gönderilmesi. |
| **Rol / yetki** | Kullanıcının ne yapabileceğini belirleyen tür: alıcı, işletme, yönetici. |
| **Guard** | NestJS'te her isteği karşılayıp "giriş yapmış mı, rolü uygun mu?" diye kontrol eden bileşen (`KimlikGuard`). |
| **PostgreSQL** | Kullandığımız ilişkisel (tablolu) veritabanı. |
| **PostGIS** | PostgreSQL'e konum ve mesafe hesaplama yeteneği ekleyen eklenti. |
| **geography / SRID 4326** | Konumu dünya üzerindeki enlem–boylam olarak tutan veri türü. 4326, GPS'in kullandığı koordinat sistemidir. |
| **GiST indeksi** | Konum gibi verilerde "yakınındakileri" hızlı bulmayı sağlayan indeks türü. |
| **ST_DWithin / ST_Distance** | PostGIS fonksiyonları: "şu mesafenin içinde mi?" ve "aradaki mesafe ne?" |
| **İndeks** | Kitaptaki dizin gibi: veritabanının tüm tabloyu taramadan aradığını bulmasını sağlar. |
| **Transaction (işlem)** | Ya hepsi ya hiçbiri: birden çok veritabanı adımının bir bütün olarak yapılması. |
| **Atomik işlem** | Bölünemeyen işlem. Kontrol ve güncelleme aynı anda yapılır, araya başka istek giremez. |
| **Yarış durumu (race condition)** | İki isteğin aynı anda aynı veriyi değiştirmeye çalışması ve sonucun sıraya göre yanlış çıkması. |
| **Satır kilidi** | Veritabanının, bir satırı güncelleyen işlem bitene kadar başkasının o satırı değiştirmesini bekletmesi. |
| **Redis** | Bellekte çalışan, çok hızlı anahtar–değer deposu. |
| **TTL (Time To Live)** | Bir verinin yaşam süresi. Süre dolunca Redis anahtarı kendisi siler. |
| **Keyspace notification** | Redis'in "şu anahtarın süresi doldu" gibi olayları yayınlaması. |
| **ORM / TypeORM** | Veritabanı tablolarını kod içindeki sınıflarla eşleyen kütüphane. |
| **Entity** | Bir tabloyu temsil eden kod sınıfı (ör. `Ilan`). |
| **Migration** | Veritabanı şemasındaki her değişikliği sırayla uygulayan numaralı dosya. Şemanın "sürüm geçmişi" gibidir. |
| **Seed** | Geliştirme ve demo için veritabanını örnek verilerle dolduran betik (`npm run seed`). |
| **Kural motoru** | İlanı yayınlamadan önce gıda güvenliği kurallarını denetleyen fonksiyon. |
| **Saf fonksiyon** | Dışarıya (veritabanı vb.) dokunmayan, aynı girdiye hep aynı çıktıyı veren fonksiyon; kolay test edilir. |
| **Swagger / OpenAPI** | API'nin uç noktalarını ve veri biçimlerini anlatan, tarayıcıdan denenebilen otomatik belge. |
| **CORS** | Tarayıcının, bir sitenin başka bir adresteki sunucuya istek atmasına izin verip vermediğini belirleyen kural. |
| **HMAC / özet (hash)** | Veriden geri döndürülemeyen sabit uzunlukta bir parmak izi üretmek. SMS kodunu açık hâliyle saklamamak için kullanıyoruz. |
| **UUID** | Tahmin edilemeyen, dünya çapında benzersiz rastgele kimlik. |
| **NestJS** | Node.js üzerinde TypeScript ile sunucu yazmaya yarayan çatı (framework). |
| **Flutter / Dart** | Google'ın tek kodla Android, iOS ve web uygulaması yapmaya yarayan çatısı ve dili. |
| **Widget** | Flutter'da ekrandaki her parça (düğme, metin, liste). |
| **Web derlemesi** | Flutter uygulamasının tarayıcıda çalışan sürümü (`flutter build web` / `flutter run -d chrome`). |
| **FCM (Firebase Cloud Messaging)** | Google'ın telefonlara anlık bildirim gönderme servisi. |
| **Netgsm** | Türkiye'de SMS gönderen bir servis sağlayıcı. |
| **Docker / docker-compose** | Programları (ör. veritabanı) her bilgisayarda aynı şekilde çalışan kutular içinde açmak; compose bunları tek dosyayla birlikte başlatır. |
| **.env** | Şifre, anahtar gibi ayarların tutulduğu, GitHub'a **gönderilmeyen** dosya. `.env.example` örnek sürümüdür. |
| **Git** | Kodun sürüm geçmişini tutan araç. |
| **Commit** | Git'te kaydedilen bir değişiklik paketi (ne, kim, ne zaman). |
| **Branch (dal)** | Ana koddan ayrılan çalışma kolu; değişiklik orada yapılır, sonra birleştirilir. |
| **main** | Projenin ana dalı; her zaman çalışan sürüm. |
| **Pull request (PR, çekme isteği)** | Bir daldaki değişikliklerin ana dala alınması için açılan istek; gözden geçirilip birleştirilir. |
| **Merge (birleştirme)** | Bir dalın değişikliklerini başka bir dala eklemek. |
| **Dal koruması** | `main`'e doğrudan değişiklik gönderilmesini engelleyen GitHub ayarı. |
| **Birim testi / uçtan uca (e2e) test** | Tek fonksiyonu deneyen test / sistemi baştan sona gerçek isteklerle deneyen test. |
| **MockClient** | Testlerde gerçek sunucu yerine sahte cevap veren HTTP istemcisi. |
| **KVKK** | Kişisel Verilerin Korunması Kanunu. |
| **Claude Code** | Geliştirmede kullandığımız, kod yazıp çalıştırabilen yapay zekâ asistanı. |
