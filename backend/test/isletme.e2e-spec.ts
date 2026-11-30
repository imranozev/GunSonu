import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { KullaniciRol } from '../src/common/enums';
import { istanbulTarihi } from '../src/common/zaman';
import { isletmeVeIlanlar, rolleGirisYap, uygulamayiBaslat, veritabaniniTemizle } from './yardimci';

describe('İşletme araçları', () => {
  let app: INestApplication;
  let isletme: { token: string };
  let ilanlar: { id: string; urun_adi: string }[];
  const api = () => request(app.getHttpServer());
  const yetki = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    app = await uygulamayiBaslat();
    await veritabaniniTemizle(app);
    ({ isletme, ilanlar } = await isletmeVeIlanlar(app, 2)); // 2 ilan × 5 adet
    const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
    const { body: rez } = await api()
      .post('/api/rezervasyonlar')
      .set(yetki(alici.token))
      .send({ ilan_id: ilanlar[0].id, adet: 2 })
      .expect(201);
    await api().post('/api/rezervasyonlar/teslim').set(yetki(isletme.token)).send({ qr_kodu: rez.qr_kodu }).expect(200);
    const baska = await rolleGirisYap(app, KullaniciRol.ALICI);
    await api().post('/api/rezervasyonlar').set(yetki(baska.token)).send({ ilan_id: ilanlar[1].id, adet: 1 }).expect(201);
  });
  afterAll(() => app.close());

  describe('GET /ilanlar/benim', () => {
    it('kendi ilanlarını durum, bekleyen ve teslim edilen adetle döner', async () => {
      const { body } = await api().get('/api/ilanlar/benim').set(yetki(isletme.token)).expect(200);
      expect(body.toplam).toBe(2);
      const [ikinci, birinci] = body.kayitlar; // yeniden eskiye
      expect(birinci).toMatchObject({ urun_adi: 'Ekmek 1', kalan_adet: 3, durum: 'yayinda', bekleyen_adet: 0, teslim_edilen_adet: 2 });
      expect(ikinci).toMatchObject({ urun_adi: 'Ekmek 2', kalan_adet: 4, durum: 'yayinda', bekleyen_adet: 1, teslim_edilen_adet: 0 });
    });

    it('başka işletmenin ilanlarını göstermez; alıcı erişemez', async () => {
      const { isletme: diger } = await isletmeVeIlanlar(app, 0);
      const { body } = await api().get('/api/ilanlar/benim').set(yetki(diger.token)).expect(200);
      expect(body).toMatchObject({ toplam: 0, kayitlar: [] });
      const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
      await api().get('/api/ilanlar/benim').set(yetki(alici.token)).expect(403);
    });
  });

  describe('GET /isletmeler/benim/rapor', () => {
    it('bu ayın israf ve bağış raporunu döner', async () => {
      const { body } = await api().get('/api/isletmeler/benim/rapor').set(yetki(isletme.token)).expect(200);
      expect(body).toEqual({
        ay: istanbulTarihi().slice(0, 7),
        ilan_sayisi: 2,
        paylasilan_urun: 10,
        teslim_edilen_urun: 2,
        gelinmeyen_urun: 0,
        kalan_urun: 0,
        kurtarma_orani: 20,
        ortalama_puan: null,
        sikayet_sayisi: 0,
      });
    });

    it('ilanı olmayan ay sıfır döner', async () => {
      const { body } = await api().get('/api/isletmeler/benim/rapor?ay=2020-01').set(yetki(isletme.token)).expect(200);
      expect(body).toMatchObject({ ay: '2020-01', ilan_sayisi: 0, paylasilan_urun: 0, kurtarma_orani: 0 });
    });

    it.each(['2026-13', '2026-1', 'kasim'])('geçersiz ay reddedilir: %s', async (ay) => {
      await api().get(`/api/isletmeler/benim/rapor?ay=${ay}`).set(yetki(isletme.token)).expect(400);
    });

    it('alıcı rapor göremez', async () => {
      const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
      await api().get('/api/isletmeler/benim/rapor').set(yetki(alici.token)).expect(403);
    });
  });

  it('yanıtlar belgedeki şemalarla aynı alanlara sahip', async () => {
    const { body: belge } = await api().get('/api/docs-json');
    const alanlar = (sema: string) => Object.keys(belge.components.schemas[sema].properties).sort();
    const { body: liste } = await api().get('/api/ilanlar/benim').set(yetki(isletme.token));
    expect(Object.keys(liste.kayitlar[0]).sort()).toEqual(alanlar('IsletmeIlani'));
    const { body: rapor } = await api().get('/api/isletmeler/benim/rapor').set(yetki(isletme.token));
    expect(Object.keys(rapor).sort()).toEqual(alanlar('AylikRapor'));
  });
});
