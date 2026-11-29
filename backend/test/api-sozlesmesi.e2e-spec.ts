import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { IsletmeTuru, KullaniciRol } from '../src/common/enums';
import { Isletme } from '../src/modules/isletme/isletme.entity';
import { rolleGirisYap, uygulamayiBaslat, veritabaniniTemizle } from './yardimci';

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
      '/api/ilanlar/yakin',
      '/api/kullanicilar/ben',
      '/api/rezervasyonlar',
      '/api/rezervasyonlar/benim',
      '/api/rezervasyonlar/teslim',
      '/api/rezervasyonlar/{id}',
    ]);
    const giris = body.paths['/api/auth/sms/dogrula'].post;
    expect(giris.responses['200'].content['application/json'].schema.$ref).toBe(
      '#/components/schemas/GirisYaniti',
    );
    expect(Object.keys(body.components.schemas.KullaniciYaniti.properties)).toEqual([
      'id', 'ad_soyad', 'telefon', 'rol', 'dogrulama_durumu', 'ihlal_sayisi', 'askiya_alinma_bitis',
    ]);
    expect(body.components.securitySchemes.bearer).toBeDefined();
  });

  it('gerçek yanıtlar belgedeki şemalarla aynı alanlara sahip', async () => {
    await veritabaniniTemizle(app);
    const api = () => request(app.getHttpServer());
    const { body: belge } = await api().get('/api/docs-json');
    const alanlar = (sema: string) => Object.keys(belge.components.schemas[sema].properties).sort();

    const isletme = await rolleGirisYap(app, KullaniciRol.ISLETME);
    await app.get(DataSource).getRepository(Isletme).save({
      sahip_id: isletme.kullanici.id,
      ad: 'Test Fırını',
      tur: IsletmeTuru.FIRIN,
      konum: { type: 'Point', coordinates: [28.859, 41.0412] },
      adres: 'Bağcılar',
      kapanis_saati: '21:00',
      onayli_mi: true,
    });
    const simdi = Date.now();
    const { body: ilan } = await api()
      .post('/api/ilanlar')
      .set('Authorization', `Bearer ${isletme.token}`)
      .send({
        urun_adi: 'Ekmek',
        kategori: 'unlu_mamul',
        toplam_adet: 5,
        kisi_basi_limit: 2,
        son_tuketim_tarihi: new Date(simdi).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' }),
        teslim_baslangic: new Date(simdi).toISOString(),
        teslim_bitis: new Date(simdi + 60 * 60_000).toISOString(),
        uygunluk_beyani: true,
      })
      .expect(201);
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

    const { body: teslim } = await api()
      .post('/api/rezervasyonlar/teslim')
      .set('Authorization', `Bearer ${isletme.token}`)
      .send({ qr_kodu: rez.qr_kodu })
      .expect(200);
    expect(Object.keys(teslim).sort()).toEqual(alanlar('TeslimYaniti'));
  });
});
