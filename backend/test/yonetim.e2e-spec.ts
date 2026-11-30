import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DogrulamaDurumu, KullaniciRol } from '../src/common/enums';
import { girisYap, isletmeVeIlanlar, rolleGirisYap, uygulamayiBaslat, veritabaniniTemizle } from './yardimci';

describe('Yönetim', () => {
  let app: INestApplication;
  let yonetici: { token: string; kullanici: { id: string } };
  const api = () => request(app.getHttpServer());
  const yetki = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    app = await uygulamayiBaslat();
    await veritabaniniTemizle(app);
    yonetici = await rolleGirisYap(app, KullaniciRol.YONETICI);
  });
  afterAll(() => app.close());

  it('yönetici olmayan hiçbir yönetim uç noktasına erişemez', async () => {
    const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
    const isletme = await rolleGirisYap(app, KullaniciRol.ISLETME);
    for (const { token } of [alici, isletme]) {
      await api().get('/api/yonetim/ozet').set(yetki(token)).expect(403);
      await api().get('/api/yonetim/kullanicilar').set(yetki(token)).expect(403);
      await api().patch(`/api/yonetim/kullanicilar/${alici.kullanici.id}`).set(yetki(token)).send({ dogrulama_durumu: 'onayli' }).expect(403);
    }
    await api().get('/api/yonetim/ozet').expect(401);
  });

  it('özet sayıları döner', async () => {
    const { body } = await api().get('/api/yonetim/ozet').set(yetki(yonetici.token)).expect(200);
    expect(body).toEqual({
      bekleyen_kullanici: expect.any(Number),
      bekleyen_isletme: expect.any(Number),
      aktif_ilan: expect.any(Number),
      bugunku_rezervasyon: expect.any(Number),
      kurtarilan_urun: expect.any(Number),
      acik_sikayet: expect.any(Number),
    });
  });

  describe('kullanıcı yönetimi', () => {
    it('yalnızca başvuranlar listelenir; başvurusuz onay reddedilir, başvuru sonrası onaylanınca rezervasyon yapabilir', async () => {
      const { ilanlar } = await isletmeVeIlanlar(app);
      const yeni = await girisYap(app); // beklemede, başvuru yok
      const url = `/api/yonetim/kullanicilar/${yeni.kullanici.id}`;
      const bekleyenler = async () => {
        const { body } = await api()
          .get('/api/yonetim/kullanicilar?dogrulama=beklemede&rol=alici&basvuru=var')
          .set(yetki(yonetici.token))
          .expect(200);
        return body.kayitlar.map((k: { id: string }) => k.id);
      };

      expect(await bekleyenler()).not.toContain(yeni.kullanici.id);
      const { body: red } = await api().patch(url).set(yetki(yonetici.token)).send({ dogrulama_durumu: 'onayli' }).expect(409);
      expect(red.message).toMatch(/Başvurusu olmayan/);

      await api()
        .post('/api/kullanicilar/ben/basvuru')
        .set(yetki(yeni.token))
        .send({ ad_soyad: 'Hatice Kaya', kurum: 'gida_bankasi', ilce: 'Bağcılar' })
        .expect(200);
      expect(await bekleyenler()).toContain(yeni.kullanici.id);

      const rezervasyon = { ilan_id: ilanlar[0].id, adet: 1 };
      await api().post('/api/rezervasyonlar').set(yetki(yeni.token)).send(rezervasyon).expect(403);
      await api().patch(url).set(yetki(yonetici.token)).send({ dogrulama_durumu: 'onayli' }).expect(200);
      await api().post('/api/rezervasyonlar').set(yetki(yeni.token)).send(rezervasyon).expect(201);
    });

    it('başvurusuz kullanıcı reddedilebilir; işletme hesabı başvurusuz onaylanabilir', async () => {
      const kisi = await girisYap(app);
      await api().patch(`/api/yonetim/kullanicilar/${kisi.kullanici.id}`).set(yetki(yonetici.token)).send({ dogrulama_durumu: 'reddedildi' }).expect(200);
      const isletme = await rolleGirisYap(app, KullaniciRol.ISLETME, DogrulamaDurumu.BEKLEMEDE);
      await api().patch(`/api/yonetim/kullanicilar/${isletme.kullanici.id}`).set(yetki(yonetici.token)).send({ dogrulama_durumu: 'onayli' }).expect(200);
    });

    it('basvuru filtresi yalnızca var/yok kabul eder', async () => {
      await api().get('/api/yonetim/kullanicilar?basvuru=belki').set(yetki(yonetici.token)).expect(400);
    });

    it('askıya alınan kullanıcı rezervasyon yapamaz; askı kaldırılınca ihlal sıfırlanır', async () => {
      const { ilanlar } = await isletmeVeIlanlar(app);
      const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
      const bitis = new Date(Date.now() + 7 * 864e5).toISOString();
      await api().patch(`/api/yonetim/kullanicilar/${alici.kullanici.id}`).set(yetki(yonetici.token)).send({ askiya_alinma_bitis: bitis }).expect(200);
      const { body } = await api().post('/api/rezervasyonlar').set(yetki(alici.token)).send({ ilan_id: ilanlar[0].id, adet: 1 }).expect(403);
      expect(body.message).toMatch(/askıda/);

      const { body: kaldirildi } = await api()
        .patch(`/api/yonetim/kullanicilar/${alici.kullanici.id}`)
        .set(yetki(yonetici.token))
        .send({ askiya_alinma_bitis: null })
        .expect(200);
      expect(kaldirildi).toMatchObject({ askiya_alinma_bitis: null, ihlal_sayisi: 0 });
      await api().post('/api/rezervasyonlar').set(yetki(alici.token)).send({ ilan_id: ilanlar[0].id, adet: 1 }).expect(201);
    });

    it('telefon ve ada göre arar', async () => {
      const kisi = await girisYap(app);
      await api().patch('/api/kullanicilar/ben').set(yetki(kisi.token)).send({ ad_soyad: 'Zeynep Arama' });
      const { body } = await api().get('/api/yonetim/kullanicilar?ara=zeynep').set(yetki(yonetici.token)).expect(200);
      expect(body.kayitlar.map((k: { id: string }) => k.id)).toEqual([kisi.kullanici.id]);
    });

    it('yönetici kendi rolünü değiştiremez ve kendini askıya alamaz', async () => {
      const url = `/api/yonetim/kullanicilar/${yonetici.kullanici.id}`;
      await api().patch(url).set(yetki(yonetici.token)).send({ rol: 'alici' }).expect(403);
      await api().patch(url).set(yetki(yonetici.token)).send({ askiya_alinma_bitis: new Date(Date.now() + 864e5).toISOString() }).expect(403);
      await api().get('/api/yonetim/ozet').set(yetki(yonetici.token)).expect(200);
    });

    it.each([
      [{ telefon: '+905000000000' }],
      [{ dogrulama_durumu: 'super' }],
      [{ askiya_alinma_bitis: '2020-01-01T00:00:00Z' }],
      [{}],
    ])('geçersiz güncellemeyi reddeder: %j', async (govde) => {
      const kisi = await girisYap(app);
      await api().patch(`/api/yonetim/kullanicilar/${kisi.kullanici.id}`).set(yetki(yonetici.token)).send(govde).expect(400);
    });
  });

  describe('işletme başvurusu ve onayı', () => {
    const basvuru = {
      ad: 'Mahalle Fırını',
      tur: 'firin',
      adres: 'Bağcılar, 1004. Sokak No: 3',
      enlem: 41.04,
      boylam: 28.86,
      kapanis_saati: '21:30',
    };

    it('başvuru onaylanınca sahibi işletme rolüne geçer ve ilan verebilir', async () => {
      const sahip = await rolleGirisYap(app, KullaniciRol.ALICI);
      const { body: isletme } = await api().post('/api/isletmeler').set(yetki(sahip.token)).send(basvuru).expect(201);
      expect(isletme).toMatchObject({ ad: 'Mahalle Fırını', onayli_mi: false, enlem: 41.04, boylam: 28.86 });
      await api().post('/api/isletmeler').set(yetki(sahip.token)).send(basvuru).expect(409);
      await api().post('/api/ilanlar').set(yetki(sahip.token)).send({}).expect(403);

      const { body: bekleyen } = await api().get('/api/yonetim/isletmeler?onayli=false').set(yetki(yonetici.token)).expect(200);
      expect(bekleyen.kayitlar[0]).toMatchObject({ id: isletme.id, sahip: { id: sahip.kullanici.id } });

      await api().patch(`/api/yonetim/isletmeler/${isletme.id}`).set(yetki(yonetici.token)).send({ onayli_mi: true }).expect(200);
      const { body: ben } = await api().get('/api/kullanicilar/ben').set(yetki(sahip.token));
      expect(ben.rol).toBe('isletme');
      const { body: benim } = await api().get('/api/isletmeler/benim').set(yetki(sahip.token)).expect(200);
      expect(benim[0].onayli_mi).toBe(true);
    });

    it.each([
      [{ enlem: 28.86, boylam: 41.04 }, 'Türkiye'],
      [{ tur: 'kasap' }, 'tur'],
      [{ kapanis_saati: '25:00' }, 'Kapanış'],
      [{ ad: 'A' }, 'adı'],
    ])('geçersiz başvuruyu reddeder: %j', async (ek, mesaj) => {
      const { token } = await girisYap(app);
      const { body } = await api().post('/api/isletmeler').set(yetki(token)).send({ ...basvuru, ...ek }).expect(400);
      expect(body.hatalar.join(' ')).toContain(mesaj);
    });
  });

  describe('ilan yönetimi', () => {
    it('ilan kaldırılınca haritadan çıkar, ayırtılamaz, bekleyen rezervasyonlar ihlalsiz iptal olur', async () => {
      const { ilanlar } = await isletmeVeIlanlar(app);
      const ilanId = ilanlar[0].id;
      const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
      const { body: rez } = await api().post('/api/rezervasyonlar').set(yetki(alici.token)).send({ ilan_id: ilanId, adet: 1 }).expect(201);

      const { body: aktif } = await api().get('/api/yonetim/ilanlar').set(yetki(yonetici.token)).expect(200);
      expect(aktif.kayitlar.find((i: { id: string }) => i.id === ilanId)).toMatchObject({ bekleyen_rezervasyon: 1 });

      const { body } = await api().post(`/api/yonetim/ilanlar/${ilanId}/kaldir`).set(yetki(yonetici.token)).expect(200);
      expect(body).toEqual({ id: ilanId, iptal_edilen_rezervasyon: 1 });
      await api().post(`/api/yonetim/ilanlar/${ilanId}/kaldir`).set(yetki(yonetici.token)).expect(400);

      const { body: harita } = await api().get('/api/ilanlar/yakin?enlem=41.039&boylam=28.8567');
      expect(harita.map((i: { id: string }) => i.id)).not.toContain(ilanId);

      const baska = await rolleGirisYap(app, KullaniciRol.ALICI);
      const { body: red } = await api().post('/api/rezervasyonlar').set(yetki(baska.token)).send({ ilan_id: ilanId, adet: 1 }).expect(409);
      expect(red.message).toMatch(/yayında değil/);

      const { body: gecmis } = await api().get('/api/kullanicilar/ben/rezervasyonlar').set(yetki(alici.token));
      expect(gecmis.kayitlar.find((k: { id: string }) => k.id === rez.id).durum).toBe('iptal');
      const { body: ben } = await api().get('/api/kullanicilar/ben').set(yetki(alici.token));
      expect(ben.ihlal_sayisi).toBe(0);

      const { body: kaldirilan } = await api().get('/api/yonetim/ilanlar?durum=kaldirilan').set(yetki(yonetici.token));
      expect(kaldirilan.kayitlar.map((i: { id: string }) => i.id)).toContain(ilanId);
    });
  });

  it('web paneli /yonetim adresinden sunulur', async () => {
    const { text } = await api().get('/yonetim/').expect(200);
    expect(text).toContain('GünSonu Yönetim');
    await api().get('/yonetim/panel.js').expect(200);
  });
});
