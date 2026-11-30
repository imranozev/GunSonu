import { Injectable, Logger } from '@nestjs/common';
import { createSign } from 'crypto';
import { readFileSync } from 'fs';

export interface Bildirim {
  baslik: string;
  govde: string;
  veri?: Record<string, string>;
}

/** Telefonlara anlık bildirim (push). Geçersiz/silinmiş token'ları döner ki temizlensin. */
export abstract class BildirimSaglayici {
  abstract gonder(tokenlar: string[], bildirim: Bildirim): Promise<{ gecersizTokenlar: string[] }>;
}

/** Geliştirme: bildirimi göndermez, günlüğe yazar. Testler son gönderimleri buradan okur. */
@Injectable()
export class SahteBildirimSaglayici extends BildirimSaglayici {
  private readonly logger = new Logger('SahteBildirim');
  readonly gonderilenler: { tokenlar: string[]; bildirim: Bildirim }[] = [];

  async gonder(tokenlar: string[], bildirim: Bildirim) {
    this.gonderilenler.push({ tokenlar, bildirim });
    this.logger.log(`${tokenlar.length} cihaza: ${bildirim.baslik} — ${bildirim.govde}`);
    return { gecersizTokenlar: [] };
  }
}

interface HizmetHesabi {
  project_id: string;
  client_email: string;
  private_key: string;
}

/**
 * Firebase Cloud Messaging HTTP v1. Ek paket gerektirmez: hizmet hesabıyla imzalı
 * JWT → OAuth erişim token'ı → messages:send. FCM_HIZMET_HESABI = Firebase konsolundan
 * indirilen JSON dosyasının yolu (git'e eklenmez).
 */
export class FcmBildirimSaglayici extends BildirimSaglayici {
  private readonly logger = new Logger('FcmBildirim');
  private erisim?: { token: string; bitis: number };

  constructor(
    private readonly hesap: HizmetHesabi,
    private readonly istek: typeof fetch = fetch,
  ) {
    super();
  }

  static dosyadan(yol: string) {
    return new FcmBildirimSaglayici(JSON.parse(readFileSync(yol, 'utf8')));
  }

  async gonder(tokenlar: string[], bildirim: Bildirim) {
    const erisim = await this.erisimTokeni();
    const url = `https://fcm.googleapis.com/v1/projects/${this.hesap.project_id}/messages:send`;
    const gecersizTokenlar: string[] = [];
    await Promise.all(
      tokenlar.map(async (token) => {
        const yanit = await this.istek(url, {
          method: 'POST',
          headers: { authorization: `Bearer ${erisim}`, 'content-type': 'application/json' },
          body: JSON.stringify({
            message: {
              token,
              notification: { title: bildirim.baslik, body: bildirim.govde },
              data: bildirim.veri ?? {},
            },
          }),
        });
        if (yanit.status === 404 || yanit.status === 400) gecersizTokenlar.push(token);
        else if (!yanit.ok) this.logger.warn(`FCM ${yanit.status}: ${await yanit.text()}`);
      }),
    );
    return { gecersizTokenlar };
  }

  private async erisimTokeni(): Promise<string> {
    if (this.erisim && this.erisim.bitis > Date.now() + 60_000) return this.erisim.token;
    const simdi = Math.floor(Date.now() / 1000);
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const icerik = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
      iss: this.hesap.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: simdi,
      exp: simdi + 3600,
    })}`;
    const imza = createSign('RSA-SHA256').update(icerik).sign(this.hesap.private_key, 'base64url');
    const yanit = await this.istek('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${icerik}.${imza}`,
      }),
    });
    if (!yanit.ok) throw new Error(`FCM erişim token'ı alınamadı (${yanit.status})`);
    const { access_token, expires_in } = (await yanit.json()) as { access_token: string; expires_in: number };
    this.erisim = { token: access_token, bitis: Date.now() + expires_in * 1000 };
    return access_token;
  }
}
