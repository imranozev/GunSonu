import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { KullaniciRol } from '../src/common/enums';
import {
  girisYap,
  isletmeVeIlanlar,
  rolleGirisYap,
  uygulamayiBaslat,
  veritabaniniTemizle,
} from './yardimci';

describe('Profil', () => {
  let app: INestApplication;
  const api = () => request(app.getHttpServer());
  const yetki = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    app = await uygulamayiBaslat();
    await veritabaniniTemizle(app);
  });
  afterAll(() => app.close());

  describe('PATCH /kullanicilar/ben', () => {
    it('ad soyadı günceller (boşlukları düzeltir)', async () => {
      const { token } = await girisYap(app);
      const { body } = await api()
        .patch('/api/kullanicilar/ben')
        .set(yetki(token))
        .send({ ad_soyad: '  Ayşe   Nur  Yılmaz ' })
        .expect(200);
      expect(body.ad_soyad).toBe('Ayşe Nur Yılmaz');
      const { body: ben } = await api().get('/api/kullanicilar/ben').set(yetki(token)).expect(200);
      expect(ben.ad_soyad).toBe('Ayşe Nur Yılmaz');
    });

    it.each([['A'], ['Ayşe123'], [''], [42]])('geçersiz ad soyadı reddeder: %p', async (ad_soyad) => {
      const { token } = await girisYap(app);
      await api().patch('/api/kullanicilar/ben').set(yetki(token)).send({ ad_soyad }).expect(400);
    });

    it.each([['rol', 'yonetici'], ['dogrulama_durumu', 'onayli'], ['telefon', '+905329999999']])(
      '%s alanı değiştirilemez (yetki yükseltme engeli)',
      async (alan, deger) => {
        const { token } = await girisYap(app);
        const { body } = await api()
          .patch('/api/kullanicilar/ben')
          .set(yetki(token))
          .send({ ad_soyad: 'Ali Veli', [alan]: deger })
          .expect(400);
        expect(body.message).toContain(alan);
        const { body: ben } = await api().get('/api/kullanicilar/ben').set(yetki(token));
        expect(ben).toMatchObject({ rol: 'alici', dogrulama_durumu: 'beklemede', ad_soyad: '' });
      },
    );

    it('giriş yapmadan 401', async () => {
      await api().patch('/api/kullanicilar/ben').send({ ad_soyad: 'Ali Veli' }).expect(401);
    });
  });

  describe('GET /kullanicilar/ben/rezervasyonlar', () => {
    let alici: { token: string };
    let baskasi: { token: string };

    beforeAll(async () => {
      const { ilanlar } = await isletmeVeIlanlar(app, 2);
      alici = await rolleGirisYap(app, KullaniciRol.ALICI);
      baskasi = await rolleGirisYap(app, KullaniciRol.ALICI);
      const rez: { id: string }[] = [];
      for (const ilan of ilanlar) {
        const { body } = await api()
          .post('/api/rezervasyonlar')
          .set(yetki(alici.token))
          .send({ ilan_id: ilan.id, adet: 1 })
          .expect(201);
        rez.push(body);
      }
      await api().delete(`/api/rezervasyonlar/${rez[0].id}`).set(yetki(alici.token)).expect(204);
    });

    it('geçmişi yeniden eskiye, toplamla döner', async () => {
      const { body } = await api().get('/api/kullanicilar/ben/rezervasyonlar').set(yetki(alici.token)).expect(200);
      expect(body).toMatchObject({ toplam: 2, sayfa: 1, adet: 20 });
      expect(body.kayitlar.map((k: { urun_adi: string }) => k.urun_adi)).toEqual(['Ekmek 2', 'Ekmek 1']);
    });

    it('QR kodu yalnızca bekleyen rezervasyonda verilir', async () => {
      const { body } = await api().get('/api/kullanicilar/ben/rezervasyonlar').set(yetki(alici.token));
      const [bekleyen, iptal] = body.kayitlar;
      expect(bekleyen).toMatchObject({ durum: 'bekliyor', qr_kodu: expect.any(String) });
      expect(iptal).toMatchObject({ durum: 'iptal', qr_kodu: null });
    });

    it('duruma göre filtreler ve sayfalar', async () => {
      const { body: iptaller } = await api()
        .get('/api/kullanicilar/ben/rezervasyonlar?durum=iptal')
        .set(yetki(alici.token));
      expect(iptaller.toplam).toBe(1);
      expect(iptaller.kayitlar[0].durum).toBe('iptal');

      const { body: sayfa2 } = await api()
        .get('/api/kullanicilar/ben/rezervasyonlar?sayfa=2&adet=1')
        .set(yetki(alici.token));
      expect(sayfa2).toMatchObject({ toplam: 2, sayfa: 2, adet: 1 });
      expect(sayfa2.kayitlar.map((k: { urun_adi: string }) => k.urun_adi)).toEqual(['Ekmek 1']);
    });

    it('başkasının rezervasyonlarını göstermez', async () => {
      const { body } = await api().get('/api/kullanicilar/ben/rezervasyonlar').set(yetki(baskasi.token));
      expect(body).toMatchObject({ toplam: 0, kayitlar: [] });
    });

    it.each(['durum=yok', 'sayfa=0', 'adet=51', 'adet=abc'])('geçersiz sorgu reddedilir: %s', async (q) => {
      await api().get(`/api/kullanicilar/ben/rezervasyonlar?${q}`).set(yetki(alici.token)).expect(400);
    });
  });
});
