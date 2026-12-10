# GünSonu: Demo Adımları (kısa)

**Klavye ve farede İmran.** Elif konuşurken İmran tıklar. Adımları sırayla yapın.

## Önce hazırla (sunumdan 30 dk önce, İmran)

1. **Postgres.app**'i aç.
2. VS Code'da `Desktop/GunSonu` klasörünü aç. Üst menüden **Terminal → New Terminal**.
3. Sadece ilk sefer: `cd backend && cp .env.example .env` yaz. Sonra `.env` dosyasını aç:
   `DB_USER` = Mac kullanıcı adın, `DB_PASSWORD` = boş, `DB_NAME=gunsonu_dev`. Kaydet, terminalde `cd ..` yaz.
4. Terminale yaz: `cd backend && npm run seed && npm run start:dev`
   → **"Nest application successfully started"** yazınca dokunma, açık kalsın.
5. Terminaldeki **+** ile ikinci terminal aç, yaz: `cd mobile && ~/development/flutter-3.35/bin/flutter run -d chrome`
   → Chrome'da harita açılır.
6. Chrome'da adres çubuğunun solundaki simge → **Konum → Engelle** → sayfayı yenile.
   → Harita Bağcılar'da açılır, altta ürünler listelenir.
7. Chrome'da yeni sekme aç: `localhost:3000/yonetim`. Giriş yapma, açık kalsın.

Provadan sonra 4. adımdaki komutu yeniden çalıştır: deneme verileri sıfırlanır.

## Demo

| # | Kim | Tıkla / yaz | Ekranda | Söyle |
|---|---|---|---|---|
| 1 | İmran | VS Code'daki 1. terminali göster | "successfully started" | "Sunucuyu NestJS ile yazdık, şu an çalışıyor." |
| 2 | Elif | Chrome'daki uygulama sekmesi | **Yakınımdaki ürünler** haritası | "Uygulamayı Flutter ile yazdık; aynı kod telefonda da çalışır." |
| 3 | İmran | Alttaki listeyi göster | Yener Fırını, Köşe Market… yanında "312 m" gibi mesafeler | "3 km içindeki dükkânları en yakından uzağa sıralıyor." |
| 4 | Elif | **Profil → SMS ile giriş yap** → `0555 000 00 01` → **Kod gönder** → `123456` → **Doğrula ve giriş yap** | Profil açılır | "Giriş ekranını ben yaptım. Şifre yok, telefona kod geliyor." |
| 5 | Elif | Profil'de çıkış simgesi → **Çıkış yap** → `0532 111 22 33` ile giriş (kod `123456`) → **Başvuru yap** → ad, kurum, ilçe yaz, KVKK kutusunu işaretle → **Başvuruyu gönder** | **"Başvuru inceleniyor"** | "Başvuru formunu ben yaptım. Belge istemiyoruz, sadece kurum ve ilçe." |
| 6 | İmran | **Çıkış yap** → yine `0555 000 00 01` ile giriş → **Harita** → **Günlük Ekmek** | Ürün detayı: teslim saati, kişi başı limit | "Her ürünün teslim saati ve kişi başı limiti var." |
| 7 | İmran | **Ayırt (60 dk)** | **Teslim kodun**: QR kodu ve geri sayım | "Stok tek komutla düşüyor; aynı anda 10 kişi denedik, eksiye inmedi." |
| 8 | Elif | Alttan **Rezervasyonlarım** | **"Teslim bekleniyor"** | "60 dakikada gelinmezse iptal olur, stok geri döner. Bunu Redis ile denedim." |
| 9 | İmran | **Çıkış yap** → `0555 000 00 00` ile giriş → **İşletme paneli → Ürün ekle** → teslim bitişini 10 dk sonraya ayarla, beyan kutusunu işaretle → **Yayınla** | **"Teslim bitişine en az 15 dakika olmalı"** | "Kurala uymayan ürünü sunucu kabul etmiyor." |
| 10 | İmran | 2. sekme (`/yonetim`) → `0555 000 00 99` → **Kod gönder** → `123456` → **Giriş yap** | Sekmeler: Onay bekleyenler, Kullanıcılar, İşletmeler, İlanlar, Şikâyetler | "Kurum başvuruları ve işletmeleri buradan onaylıyor." |
| 11 | Elif | **Onay bekleyenler** → 5. adımdaki kişi → **Onayla** | Satırda kurum ve ilçe yazar | "Bu bilgiler benim formumdan geliyor. Onaylanınca ürün ayırtabilir." |

## Bir şey bozulursa

- **Harita boş:** konumu engelle, sayfayı yenile.
- **Kod gelmiyor:** 1 dakika bekle (aynı numaraya dakikada bir kod gider).
- **Hiçbir şey açılmıyor:** `docs/gorseller/` klasöründeki ekran görüntülerini göster.

## Hoca sorarsa (tek cümle)

- **Elif'e "Sen ne yaptın?"** → "Giriş ekranını, başvuru formunu ve başvurunun sunucu kısmını yaptım; Redis'i Docker'da denedim. İşletme ekranlarını zaman yetmediği için İmran tamamladı."
- **"Aynı anda iki kişi son ürünü isterse?"** (İmran) → "Stok 3'tü, 10 kişi aynı anda denedi, 3 kişi aldı, 7 kişiye 'tükendi' dendi."
- **"Gerçek SMS var mı?"** (İmran) → "Kodu hazır, Netgsm hesabı henüz açılmadı."
