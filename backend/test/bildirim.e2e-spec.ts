import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { KullaniciRol, DogrulamaDurumu } from '../src/common/enums';
import { BildirimSaglayici, SahteBildirimSaglayici } from '../src/modules/bildirim/bildirim-saglayici';
import { isletmeVeIlanlar, rolleGirisYap, uygulamayiBaslat, veritabaniniTemizle } from './yardimci';

describe('Yeni ilan bildirimi', () => {
  let app: INestApplication;
  const api = () => request(app.getHttpServer());
  const yetki = (token: string) => ({ Authorization: `Bearer ${token}` });
  const ac = (token: string, ek: object) =>
    api().put('/api/kullanicilar/ben/bildirim').set(yetki(token)).send({ acik: true, token: 'cihaz-token-x', ...ek });

  beforeAll(async () => {
    app = await uygulamayiBaslat();
    await veritabaniniTemizle(app);
  });
  afterAll(() => app.close());

  it('açılınca konum ~1 km\'ye yuvarlanır, kapatılınca token ve konum silinir', async () => {
    const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
    const { body } = await ac(alici.token, { enlem: 41.03912, boylam: 28.85678 }).expect(200);
    expect(body.bildirim_acik).toBe(true);
    const sorgu = `SELECT bildirim_tokeni, ST_AsText(bildirim_konumu) AS konum FROM kullanici WHERE id = $1`;
    const [kayit] = await app.get(DataSource).query(sorgu, [alici.kullanici.id]);
    expect(kayit).toEqual({ bildirim_tokeni: 'cihaz-token-x', konum: 'POINT(28.86 41.04)' });

    await api().put('/api/kullanicilar/ben/bildirim').set(yetki(alici.token)).send({ acik: false }).expect(200);
    const [silinmis] = await app.get(DataSource).query(sorgu, [alici.kullanici.id]);
    expect(silinmis).toEqual({ bildirim_tokeni: null, konum: null });
  });

  it.each([[{ acik: 'evet' }], [{ acik: true, enlem: 41, boylam: 28 }], [{ acik: true, token: 'cihaz-token-x', enlem: 99, boylam: 28 }]])(
    'geçersiz ayar 400: %j',
    async (govde) => {
      const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
      await api().put('/api/kullanicilar/ben/bildirim').set(yetki(alici.token)).send(govde).expect(400);
    },
  );

  it('yeni ilan yalnızca yakındaki, onaylı, askıda olmayan ve bildirimi açık alıcılara gider', async () => {
    const ds = app.get(DataSource);
    const yakin = await rolleGirisYap(app, KullaniciRol.ALICI);
    await ac(yakin.token, { token: 'yakin-token', enlem: 41.04, boylam: 28.86 }).expect(200);
    const uzak = await rolleGirisYap(app, KullaniciRol.ALICI); // Kadıköy
    await ac(uzak.token, { token: 'uzak-token', enlem: 40.99, boylam: 29.03 }).expect(200);
    const onaysiz = await rolleGirisYap(app, KullaniciRol.ALICI, DogrulamaDurumu.BEKLEMEDE);
    await ac(onaysiz.token, { token: 'onaysiz-token', enlem: 41.04, boylam: 28.86 }).expect(200);
    const askida = await rolleGirisYap(app, KullaniciRol.ALICI);
    await ac(askida.token, { token: 'askida-token', enlem: 41.04, boylam: 28.86 }).expect(200);
    await ds.query(`UPDATE kullanici SET askiya_alinma_bitis = now() + interval '1 day' WHERE id = $1`, [askida.kullanici.id]);

    const sahte = app.get(BildirimSaglayici) as SahteBildirimSaglayici;
    sahte.gonderilenler.length = 0;
    await isletmeVeIlanlar(app); // Test Fırını, Bağcılar; "Ekmek 1"

    for (let i = 0; i < 40 && sahte.gonderilenler.length === 0; i++) await new Promise((r) => setTimeout(r, 25));
    expect(sahte.gonderilenler).toHaveLength(1);
    expect(sahte.gonderilenler[0].tokenlar).toEqual(['yakin-token']);
    expect(sahte.gonderilenler[0].bildirim).toMatchObject({
      baslik: 'Yakınında yeni ürün: Test Fırını',
      govde: expect.stringMatching(/^5 Ekmek 1 · \d\d:\d\d'e kadar$/),
      veri: { ilan_id: expect.any(String) },
    });
  });
});
