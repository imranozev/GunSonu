import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { DogrulamaDurumu, IsletmeTuru, KullaniciRol } from '../src/common/enums';
import { istanbulTarihi } from '../src/common/zaman';
import { Isletme } from '../src/modules/isletme/isletme.entity';
import { SahteSmsSaglayici, SmsSaglayici } from '../src/modules/auth/sms-saglayici';
import { Kullanici } from '../src/modules/kullanici/kullanici.entity';
import { uygulamayiYapilandir } from '../src/uygulama';

export async function uygulamayiBaslat(): Promise<INestApplication> {
  const modul = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = uygulamayiYapilandir(modul.createNestApplication({ logger: ['error'] }));
  await app.init();
  return app;
}

export async function veritabaniniTemizle(app: INestApplication) {
  await app
    .get(DataSource)
    .query('TRUNCATE degerlendirme, rezervasyon, ilan, isletme, kullanici, sms_kodu CASCADE');
}

let sayac = 0;
/** Her çağrıda farklı numara: SMS'in 60 sn yeniden gönderme sınırına takılmamak için. */
export const yeniTelefon = () => `+90532${String(1_000_000 + ++sayac).slice(-7)}`;

/** Sahte SMS sağlayıcısının bu numaraya gönderdiği son kod. */
export function sonKod(app: INestApplication, telefon: string): string {
  const sms = app.get(SmsSaglayici) as SahteSmsSaglayici;
  return /(\d{6})/.exec(sms.gonderilenler.get(telefon) ?? '')![1];
}

/** SMS ile giriş yapar, JWT ve kullanıcıyı döner. */
export async function girisYap(app: INestApplication, telefon = yeniTelefon()) {
  const sunucu = app.getHttpServer();
  await request(sunucu).post('/api/auth/sms').send({ telefon }).expect(204);
  const yanit = await request(sunucu)
    .post('/api/auth/sms/dogrula')
    .send({ telefon, kod: sonKod(app, telefon) })
    .expect(200);
  return yanit.body as { token: string; kullanici: { id: string; telefon: string } };
}

/** Rol/onay durumu ayarlanmış kullanıcıyla giriş yapar. */
export async function rolleGirisYap(
  app: INestApplication,
  rol: KullaniciRol,
  dogrulama = DogrulamaDurumu.ONAYLI,
) {
  const oturum = await girisYap(app);
  await app
    .get(DataSource)
    .getRepository(Kullanici)
    .update(oturum.kullanici.id, { rol, dogrulama_durumu: dogrulama });
  // KimlikGuard rolü her istekte veritabanından okur; mevcut token yeterli
  return oturum;
}

/** Onaylı işletmesi olan bir işletme hesabı açar ve API üzerinden ilan verir. */
export async function isletmeVeIlanlar(app: INestApplication, ilanSayisi = 1) {
  const isletme = await rolleGirisYap(app, KullaniciRol.ISLETME);
  await app.get(DataSource).getRepository(Isletme).save({
    sahip_id: isletme.kullanici.id,
    ad: 'Test Fırını',
    tur: IsletmeTuru.FIRIN,
    konum: { type: 'Point', coordinates: [28.859, 41.0412] },
    adres: 'Bağcılar',
    // 05:59 = gece yarısından sonra kapanır: testler günün her saatinde çalışabilsin
    kapanis_saati: '05:59',
    onayli_mi: true,
  });
  const simdi = Date.now();
  const ilanlar: { id: string; urun_adi: string }[] = [];
  for (let i = 1; i <= ilanSayisi; i++) {
    const { body } = await request(app.getHttpServer())
      .post('/api/ilanlar')
      .set('Authorization', `Bearer ${isletme.token}`)
      .send({
        urun_adi: `Ekmek ${i}`,
        kategori: 'unlu_mamul',
        toplam_adet: 5,
        kisi_basi_limit: 2,
        // Yarın tarihli: gece 23:00'ten sonra da teslim son tüketim gününü aşmasın
        son_tuketim_tarihi: istanbulTarihi(new Date(simdi + 24 * 3_600_000)),
        teslim_baslangic: new Date(simdi).toISOString(),
        teslim_bitis: new Date(simdi + 60 * 60_000).toISOString(),
        uygunluk_beyani: true,
      })
      .expect(201);
    ilanlar.push(body);
  }
  return { isletme, ilanlar };
}
