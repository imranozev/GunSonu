import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { KullaniciRol } from '../src/common/enums';
import { isletmeVeIlanlar, rolleGirisYap, uygulamayiBaslat, veritabaniniTemizle } from './yardimci';

describe('Değerlendirme ve şikâyet', () => {
  let app: INestApplication;
  let isletme: { token: string };
  let yonetici: { token: string };
  let ilanlar: { id: string }[];
  const api = () => request(app.getHttpServer());
  const yetki = (token: string) => ({ Authorization: `Bearer ${token}` });
  const sql = (q: string, p: unknown[]) => app.get(DataSource).query(q, p);

  /** Yeni alıcı ayırtır; teslim=true ise işletme QR'ı okutur. */
  async function rezervasyon(ilanNo: number, teslim: boolean) {
    const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
    const { body } = await api()
      .post('/api/rezervasyonlar')
      .set(yetki(alici.token))
      .send({ ilan_id: ilanlar[ilanNo].id, adet: 1 })
      .expect(201);
    if (teslim) {
      await api().post('/api/rezervasyonlar/teslim').set(yetki(isletme.token)).send({ qr_kodu: body.qr_kodu }).expect(200);
    }
    return { alici, id: body.id as string, url: `/api/rezervasyonlar/${body.id}/degerlendirme` };
  }

  beforeAll(async () => {
    app = await uygulamayiBaslat();
    await veritabaniniTemizle(app);
    ({ isletme, ilanlar } = await isletmeVeIlanlar(app, 2));
    // Her test yeni rezervasyon açıyor; 5 adetlik test stoğu yetmez
    await sql('UPDATE ilan SET toplam_adet = 100, kalan_adet = 100', []);
    yonetici = await rolleGirisYap(app, KullaniciRol.YONETICI);
  });
  afterAll(() => app.close());

  it('teslim edilen rezervasyon bir kez puanlanır', async () => {
    const r = await rezervasyon(0, true);
    const { body } = await api().post(r.url).set(yetki(r.alici.token)).send({ puan: 5, yorum: 'Ekmekler tazeydi' }).expect(201);
    expect(body).toMatchObject({ rezervasyon_id: r.id, puan: 5, yorum: 'Ekmekler tazeydi', sikayet_mi: false });
    await api().post(r.url).set(yetki(r.alici.token)).send({ puan: 4 }).expect(409);
  });

  it.each([[{ puan: 0 }], [{ puan: 6 }], [{ puan: 'beş' }], [{ puan: 3, sikayet_mi: true, yorum: 'kısa' }], [{ puan: 3, yorum: 'x'.repeat(501) }]])(
    'geçersiz değerlendirme 400: %j',
    async (govde) => {
      const r = await rezervasyon(0, true);
      await api().post(r.url).set(yetki(r.alici.token)).send(govde).expect(400);
    },
  );

  it('teslim alınmamış (bekleyen) rezervasyon değerlendirilemez', async () => {
    const r = await rezervasyon(1, false);
    await api().post(r.url).set(yetki(r.alici.token)).send({ puan: 5 }).expect(403);
  });

  it('süresi dolan rezervasyonda yalnızca şikâyet açılabilir; yönetici görür ve kapatır', async () => {
    const r = await rezervasyon(1, false);
    await sql(`UPDATE rezervasyon SET durum = 'suresi_doldu' WHERE id = $1`, [r.id]);
    await api().post(r.url).set(yetki(r.alici.token)).send({ puan: 1 }).expect(403);
    const { body: sikayet } = await api()
      .post(r.url)
      .set(yetki(r.alici.token))
      .send({ puan: 1, sikayet_mi: true, yorum: 'Fırına gittim, ürünü vermediler' })
      .expect(201);

    const { body: ozet } = await api().get('/api/yonetim/ozet').set(yetki(yonetici.token));
    expect(ozet.acik_sikayet).toBe(1);
    const { body: liste } = await api().get('/api/yonetim/sikayetler').set(yetki(yonetici.token)).expect(200);
    expect(liste.kayitlar[0]).toMatchObject({
      id: sikayet.id,
      yorum: 'Fırına gittim, ürünü vermediler',
      rezervasyon_durumu: 'suresi_doldu',
      isletme_adi: 'Test Fırını',
      isletme_sikayet_sayisi: 1,
      alici_telefon: expect.stringMatching(/^\+905/),
    });

    await api().post(`/api/yonetim/sikayetler/${sikayet.id}/incelendi`).set(yetki(yonetici.token)).expect(200);
    await api().post(`/api/yonetim/sikayetler/${sikayet.id}/incelendi`).set(yetki(yonetici.token)).expect(404);
    const { body: acik } = await api().get('/api/yonetim/sikayetler').set(yetki(yonetici.token));
    expect(acik.toplam).toBe(0);
    const { body: incelenen } = await api().get('/api/yonetim/sikayetler?durum=incelendi').set(yetki(yonetici.token));
    expect(incelenen.kayitlar.map((k: { id: string }) => k.id)).toContain(sikayet.id);
  });

  it('başkasının rezervasyonu değerlendirilemez; işletme değerlendiremez', async () => {
    const r = await rezervasyon(0, true);
    const baska = await rolleGirisYap(app, KullaniciRol.ALICI);
    await api().post(r.url).set(yetki(baska.token)).send({ puan: 5 }).expect(404);
    await api().post(r.url).set(yetki(isletme.token)).send({ puan: 5 }).expect(403);
  });

  it('7 günden eski rezervasyon değerlendirilemez', async () => {
    const r = await rezervasyon(0, true);
    await sql(`UPDATE rezervasyon SET olusma_zamani = now() - interval '8 days' WHERE id = $1`, [r.id]);
    const { body } = await api().post(r.url).set(yetki(r.alici.token)).send({ puan: 5 }).expect(403);
    expect(body.message).toMatch(/7 gün/);
  });

  it('puan ve şikâyet işletmenin aylık raporuna yansır', async () => {
    const { body } = await api().get('/api/isletmeler/benim/rapor').set(yetki(isletme.token)).expect(200);
    expect(body).toMatchObject({ ortalama_puan: 5, sikayet_sayisi: 1 });
  });

  it('yönetici olmayan şikâyetleri göremez', async () => {
    await api().get('/api/yonetim/sikayetler').set(yetki(isletme.token)).expect(403);
  });

  it('yanıt belgedeki şemayla aynı alanlara sahip', async () => {
    const { body: belge } = await api().get('/api/docs-json');
    const r = await rezervasyon(0, true);
    const { body } = await api().post(r.url).set(yetki(r.alici.token)).send({ puan: 4 }).expect(201);
    expect(Object.keys(body).sort()).toEqual(Object.keys(belge.components.schemas.DegerlendirmeYaniti.properties).sort());
  });
});
