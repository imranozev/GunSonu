import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { KullaniciRol } from '../src/common/enums';
import { isletmeVeIlanlar, rolleGirisYap, uygulamayiBaslat, veritabaniniTemizle } from './yardimci';

// 1×1 piksel geçerli PNG
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
  'base64',
);

describe('İlan fotoğrafı', () => {
  let app: INestApplication;
  let isletme: { token: string };
  let ilanId: string;
  const api = () => request(app.getHttpServer());
  const yetki = (token: string) => ({ Authorization: `Bearer ${token}` });
  const yukle = (token: string, id: string, icerik: Buffer, ad = 'ekmek.png') =>
    api().post(`/api/ilanlar/${id}/fotograf`).set(yetki(token)).attach('fotograf', icerik, ad);

  beforeAll(async () => {
    app = await uygulamayiBaslat();
    await veritabaniniTemizle(app);
    let ilanlar;
    ({ isletme, ilanlar } = await isletmeVeIlanlar(app));
    ilanId = ilanlar[0].id;
  });
  afterAll(() => app.close());

  it('yüklenen fotoğraf sunulur ve haritadaki ilanda görünür', async () => {
    const { body } = await yukle(isletme.token, ilanId, PNG).expect(200);
    expect(body.foto_url).toMatch(new RegExp(`^/yuklemeler/${ilanId}-[0-9a-f]+\\.png$`));
    const dosya = await api().get(body.foto_url).expect(200);
    expect(dosya.headers['content-type']).toBe('image/png');
    expect(dosya.headers['x-content-type-options']).toBe('nosniff');
    const { body: harita } = await api().get('/api/ilanlar/yakin?enlem=41.039&boylam=28.8567');
    expect(harita.find((i: { id: string }) => i.id === ilanId).foto_url).toBe(body.foto_url);
  });

  it('yeni fotoğraf eskisinin yerine geçer, eski dosya silinir', async () => {
    const { body: ilk } = await yukle(isletme.token, ilanId, PNG).expect(200);
    const { body: ikinci } = await yukle(isletme.token, ilanId, PNG).expect(200);
    expect(ikinci.foto_url).not.toBe(ilk.foto_url);
    await api().get(ilk.foto_url).expect(404);
  });

  it('resim olmayan dosya .png adıyla da olsa reddedilir', async () => {
    const { body } = await yukle(isletme.token, ilanId, Buffer.from('<script>alert(1)</script>'), 'kotu.png').expect(400);
    expect(body.message).toMatch(/JPEG, PNG ya da WebP/);
  });

  it('dosyasız istek 400, 5 MB üstü 413', async () => {
    await api().post(`/api/ilanlar/${ilanId}/fotograf`).set(yetki(isletme.token)).expect(400);
    await yukle(isletme.token, ilanId, Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)])).expect(413);
  });

  it('başka işletmenin ilanına 404, alıcıya 403', async () => {
    const { isletme: diger } = await isletmeVeIlanlar(app, 0);
    await yukle(diger.token, ilanId, PNG).expect(404);
    const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
    await yukle(alici.token, ilanId, PNG).expect(403);
  });
});
