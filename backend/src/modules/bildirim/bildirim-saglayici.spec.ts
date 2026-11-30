import { createVerify, generateKeyPairSync } from 'crypto';
import { FcmBildirimSaglayici } from './bildirim-saglayici';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const hesap = {
  project_id: 'gunsonu-test',
  client_email: 'fcm@gunsonu-test.iam.gserviceaccount.com',
  private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
};
const json = (veri: object, durum = 200) => ({ ok: durum < 300, status: durum, json: async () => veri, text: async () => '' }) as Response;

describe('FcmBildirimSaglayici', () => {
  it('imzalı JWT ile erişim token\'ı alır, her cihaza gönderir, geçersiz token\'ı bildirir', async () => {
    const istek = jest.fn(async (url: string, secenek: RequestInit) => {
      if (url.includes('oauth2')) return json({ access_token: 'erisim-123', expires_in: 3600 });
      const { message } = JSON.parse(String(secenek.body));
      return json({}, message.token === 'silinmis' ? 404 : 200);
    });
    const fcm = new FcmBildirimSaglayici(hesap, istek as unknown as typeof fetch);
    const sonuc = await fcm.gonder(['cihaz-1', 'silinmis'], { baslik: 'Yeni ürün', govde: '12 ekmek', veri: { ilan_id: 'x' } });
    expect(sonuc.gecersizTokenlar).toEqual(['silinmis']);

    // JWT, hizmet hesabının anahtarıyla RS256 imzalı ve doğru kapsamda
    const assertion = new URLSearchParams(String(istek.mock.calls[0][1].body)).get('assertion')!;
    const [bas, yuk, imza] = assertion.split('.');
    expect(createVerify('RSA-SHA256').update(`${bas}.${yuk}`).verify(publicKey, imza, 'base64url')).toBe(true);
    expect(JSON.parse(Buffer.from(yuk, 'base64url').toString())).toMatchObject({
      iss: hesap.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
    });

    const gonderim = istek.mock.calls.find(([u]) => u.includes('messages:send'))!;
    expect(gonderim[0]).toBe('https://fcm.googleapis.com/v1/projects/gunsonu-test/messages:send');
    expect((gonderim[1].headers as Record<string, string>).authorization).toBe('Bearer erisim-123');
    expect(JSON.parse(String(gonderim[1].body)).message).toMatchObject({
      notification: { title: 'Yeni ürün', body: '12 ekmek' },
      data: { ilan_id: 'x' },
    });

    // Erişim token'ı önbellekte: ikinci gönderimde yeniden alınmaz
    await fcm.gonder(['cihaz-1'], { baslik: 'a', govde: 'b' });
    expect(istek.mock.calls.filter(([u]) => u.includes('oauth2'))).toHaveLength(1);
  });
});
