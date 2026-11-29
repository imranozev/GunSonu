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
