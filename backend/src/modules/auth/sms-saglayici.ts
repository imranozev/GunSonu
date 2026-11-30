import { Injectable, Logger } from '@nestjs/common';

/** SMS gönderimi. Gerçek sağlayıcı (Netgsm, İleti Merkezi vb.) seçilince bu sınıf uygulanır. */
export abstract class SmsSaglayici {
  abstract gonder(telefon: string, mesaj: string): Promise<void>;
}

/**
 * Geliştirme için sahte sağlayıcı: SMS göndermez, kodu sunucu günlüğüne yazar.
 * Üretimde (NODE_ENV=production) kullanılamaz; AuthModule açılışta engeller.
 */
@Injectable()
export class SahteSmsSaglayici extends SmsSaglayici {
  private readonly logger = new Logger('SahteSms');
  /** Testler son gönderilen mesajı buradan okur. */
  readonly gonderilenler = new Map<string, string>();

  async gonder(telefon: string, mesaj: string) {
    this.gonderilenler.set(telefon, mesaj);
    this.logger.log(`${telefon} → ${mesaj}`);
  }
}

/**
 * Netgsm (https://www.netgsm.com.tr). Gerekli ortam değişkenleri: NETGSM_KULLANICI,
 * NETGSM_SIFRE, NETGSM_BASLIK (Netgsm'de onaylı gönderici adı). Yanıt "00 ..." ise başarılı.
 */
export class NetgsmSmsSaglayici extends SmsSaglayici {
  constructor(
    private readonly ayar: { kullanici: string; sifre: string; baslik: string },
    private readonly istek: typeof fetch = fetch,
  ) {
    super();
  }

  async gonder(telefon: string, mesaj: string) {
    const yanit = await this.istek('https://api.netgsm.com.tr/sms/send/get', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        usercode: this.ayar.kullanici,
        password: this.ayar.sifre,
        gsmno: telefon.replace(/^\+/, ''),
        message: mesaj,
        msgheader: this.ayar.baslik,
        dil: 'TR',
      }),
    });
    const metin = (await yanit.text()).trim();
    if (!yanit.ok || !/^(00|01|02)\b/.test(metin)) {
      // Netgsm hata kodları: 20 mesaj, 30 kullanıcı/şifre ya da IP, 40 başlık, 70 parametre
      throw new Error(`Netgsm SMS gönderilemedi: ${metin.slice(0, 40)}`);
    }
  }
}
