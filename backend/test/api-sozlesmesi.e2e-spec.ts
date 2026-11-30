import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { KullaniciRol } from '../src/common/enums';
import { isletmeVeIlanlar, rolleGirisYap, uygulamayiBaslat, veritabaniniTemizle } from './yardimci';

describe('API sözleşmesi (OpenAPI)', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await uygulamayiBaslat()));
  afterAll(() => app.close());

  it('Swagger arayüzü giriş gerektirmeden açılır', async () => {
    const { text } = await request(app.getHttpServer()).get('/api/docs').expect(200);
    expect(text).toContain('GünSonu API');
  });

  it('tüm uç noktalar ve şemaları belgede', async () => {
    const { body } = await request(app.getHttpServer()).get('/api/docs-json').expect(200);
    expect(Object.keys(body.paths).sort()).toEqual([
      '/api/auth/sms',
      '/api/auth/sms/dogrula',
      '/api/ilanlar',
      '/api/ilanlar/benim',
      '/api/ilanlar/yakin',
      '/api/ilanlar/{id}/fotograf',
      '/api/isletmeler',
      '/api/isletmeler/benim',
      '/api/isletmeler/benim/rapor',
      '/api/kullanicilar/ben',
      '/api/kullanicilar/ben/basvuru',
      '/api/kullanicilar/ben/bildirim',
      '/api/kullanicilar/ben/rezervasyonlar',
      '/api/rezervasyonlar',
      '/api/rezervasyonlar/benim',
      '/api/rezervasyonlar/teslim',
      '/api/rezervasyonlar/{id}',
      '/api/rezervasyonlar/{id}/degerlendirme',
      '/api/yonetim/ilanlar',
      '/api/yonetim/ilanlar/{id}/kaldir',
      '/api/yonetim/isletmeler',
      '/api/yonetim/isletmeler/{id}',
      '/api/yonetim/kullanicilar',
      '/api/yonetim/kullanicilar/{id}',
      '/api/yonetim/ozet',
      '/api/yonetim/sikayetler',
      '/api/yonetim/sikayetler/{id}/incelendi',
    ]);
    const giris = body.paths['/api/auth/sms/dogrula'].post;
    expect(giris.responses['200'].content['application/json'].schema.$ref).toBe(
      '#/components/schemas/GirisYaniti',
    );
    expect(Object.keys(body.components.schemas.KullaniciYaniti.properties)).toEqual([
      'id', 'ad_soyad', 'telefon', 'rol', 'dogrulama_durumu', 'ihlal_sayisi', 'askiya_alinma_bitis',
      'basvuru_zamani', 'bildirim_acik',
    ]);
    expect(body.components.securitySchemes.bearer).toBeDefined();
  });

  it('gerçek yanıtlar belgedeki şemalarla aynı alanlara sahip', async () => {
    await veritabaniniTemizle(app);
    const api = () => request(app.getHttpServer());
    const { body: belge } = await api().get('/api/docs-json');
    const alanlar = (sema: string) => Object.keys(belge.components.schemas[sema].properties).sort();

    const { isletme, ilanlar: [ilan] } = await isletmeVeIlanlar(app);
    expect(Object.keys(ilan).sort()).toEqual(alanlar('IlanYaniti'));

    const { body: yakin } = await api().get('/api/ilanlar/yakin?enlem=41.039&boylam=28.8567').expect(200);
    expect(Object.keys(yakin[0]).sort()).toEqual(alanlar('YakinIlanYaniti'));

    const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
    const { body: rez } = await api()
      .post('/api/rezervasyonlar')
      .set('Authorization', `Bearer ${alici.token}`)
      .send({ ilan_id: ilan.id, adet: 1 })
      .expect(201);
    expect(Object.keys(rez).sort()).toEqual(alanlar('RezervasyonYaniti'));

    const { body: benim } = await api()
      .get('/api/rezervasyonlar/benim')
      .set('Authorization', `Bearer ${alici.token}`)
      .expect(200);
    expect(Object.keys(benim[0]).sort()).toEqual(alanlar('RezervasyonOzeti'));

    const { body: gecmis } = await api()
      .get('/api/kullanicilar/ben/rezervasyonlar')
      .set('Authorization', `Bearer ${alici.token}`)
      .expect(200);
    expect(Object.keys(gecmis).sort()).toEqual(alanlar('RezervasyonGecmisiYaniti'));
    expect(Object.keys(gecmis.kayitlar[0]).sort()).toEqual(alanlar('RezervasyonGecmisKaydi'));

    const { body: teslim } = await api()
      .post('/api/rezervasyonlar/teslim')
      .set('Authorization', `Bearer ${isletme.token}`)
      .send({ qr_kodu: rez.qr_kodu })
      .expect(200);
    expect(Object.keys(teslim).sort()).toEqual(alanlar('TeslimYaniti'));
  });
});
