import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { KullaniciRol } from '../src/common/enums';
import {
  girisYap,
  rolleGirisYap,
  sonKod,
  uygulamayiBaslat,
  veritabaniniTemizle,
  yeniTelefon,
} from './yardimci';

describe('Kimlik doğrulama (SMS + JWT)', () => {
  let app: INestApplication;
  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await uygulamayiBaslat();
    await veritabaniniTemizle(app);
  });
  afterAll(() => app.close());

  it('kod gönderir, doğru kodla giriş yapar ve yeni alıcı hesabı açar', async () => {
    const telefon = yeniTelefon();
    await api().post('/api/auth/sms').send({ telefon }).expect(204);
    const { body } = await api()
      .post('/api/auth/sms/dogrula')
      .send({ telefon, kod: sonKod(app, telefon) })
      .expect(200);

    expect(body.token).toEqual(expect.any(String));
    expect(body.kullanici).toMatchObject({
      telefon,
      rol: 'alici',
      dogrulama_durumu: 'beklemede',
      ihlal_sayisi: 0,
      askiya_alinma_bitis: null,
    });
  });

  it('numarayı farklı yazımlardan +90 biçimine çevirir', async () => {
    await api().post('/api/auth/sms').send({ telefon: '0533 111 22 33' }).expect(204);
    const { body } = await api()
      .post('/api/auth/sms/dogrula')
      .send({ telefon: '533-111-2233', kod: sonKod(app, '+905331112233') })
      .expect(200);
    expect(body.kullanici.telefon).toBe('+905331112233');
  });

  it('geçersiz numarayı reddeder', async () => {
    await api().post('/api/auth/sms').send({ telefon: '0212 123 45 67' }).expect(400);
    await api().post('/api/auth/sms').send({}).expect(400);
  });

  it('60 sn dolmadan yeni kod göndermez', async () => {
    const telefon = yeniTelefon();
    await api().post('/api/auth/sms').send({ telefon }).expect(204);
    const { body } = await api().post('/api/auth/sms').send({ telefon }).expect(429);
    expect(body.message).toMatch(/sn bekleyin/);
  });

  it('hatalı kodu reddeder; 5 hatadan sonra doğru kod da kabul edilmez', async () => {
    const telefon = yeniTelefon();
    await api().post('/api/auth/sms').send({ telefon }).expect(204);
    const dogru = sonKod(app, telefon);
    const yanlis = dogru === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) {
      await api().post('/api/auth/sms/dogrula').send({ telefon, kod: yanlis }).expect(401);
    }
    await api().post('/api/auth/sms/dogrula').send({ telefon, kod: dogru }).expect(429);
  });

  it('kod bir kez kullanılabilir', async () => {
    const telefon = yeniTelefon();
    await api().post('/api/auth/sms').send({ telefon }).expect(204);
    const kod = sonKod(app, telefon);
    await api().post('/api/auth/sms/dogrula').send({ telefon, kod }).expect(200);
    await api().post('/api/auth/sms/dogrula').send({ telefon, kod }).expect(401);
  });

  it('süresi dolan kodu reddeder', async () => {
    const telefon = yeniTelefon();
    await api().post('/api/auth/sms').send({ telefon }).expect(204);
    await app
      .get(DataSource)
      .query(`UPDATE sms_kodu SET son_gecerlilik = now() - interval '1 second' WHERE telefon = $1`, [telefon]);
    await api()
      .post('/api/auth/sms/dogrula')
      .send({ telefon, kod: sonKod(app, telefon) })
      .expect(401);
  });

  describe('korunan uç noktalar', () => {
    it('token olmadan 401, geçersiz token ile 401, geçerli token ile 200', async () => {
      await api().get('/api/kullanicilar/ben').expect(401);
      await api().get('/api/kullanicilar/ben').set('Authorization', 'Bearer bozuk.token').expect(401);
      const { token, kullanici } = await girisYap(app);
      const { body } = await api()
        .get('/api/kullanicilar/ben')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(body.id).toBe(kullanici.id);
    });

    it('silinen kullanıcının token\'ı geçersiz olur', async () => {
      const { token, kullanici } = await girisYap(app);
      await app.get(DataSource).query('DELETE FROM kullanici WHERE id = $1', [kullanici.id]);
      await api().get('/api/kullanicilar/ben').set('Authorization', `Bearer ${token}`).expect(401);
    });

    it('harita giriş yapmadan görülebilir', async () => {
      await api().get('/api/ilanlar/yakin?enlem=41.039&boylam=28.8567').expect(200);
    });

    it('x-kullanici-id başlığı yalnızca geliştirme ayarı açıkken kabul edilir', async () => {
      const { kullanici } = await girisYap(app);
      await api().get('/api/kullanicilar/ben').set('x-kullanici-id', kullanici.id).expect(401);
      process.env.GELISTIRME_KIMLIK_BASLIGI = 'true';
      try {
        await api().get('/api/kullanicilar/ben').set('x-kullanici-id', kullanici.id).expect(200);
        process.env.NODE_ENV = 'production';
        await api().get('/api/kullanicilar/ben').set('x-kullanici-id', kullanici.id).expect(401);
      } finally {
        process.env.NODE_ENV = 'test';
        delete process.env.GELISTIRME_KIMLIK_BASLIGI;
      }
    });
  });

  describe('rol kontrolü', () => {
    it('alıcı ilan veremez, işletme verebilir (kurallara takılır ama yetki geçer)', async () => {
      const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
      await api().post('/api/ilanlar').set('Authorization', `Bearer ${alici.token}`).send({}).expect(403);

      const isletme = await rolleGirisYap(app, KullaniciRol.ISLETME);
      const yanit = await api()
        .post('/api/ilanlar')
        .set('Authorization', `Bearer ${isletme.token}`)
        .send({});
      expect(yanit.status).not.toBe(401);
      expect(yanit.body.message).not.toBe('Bu işlem için yetkiniz yok');
    });

    it('işletme rezervasyon yapamaz, alıcı QR teslim alamaz', async () => {
      const isletme = await rolleGirisYap(app, KullaniciRol.ISLETME);
      await api()
        .post('/api/rezervasyonlar')
        .set('Authorization', `Bearer ${isletme.token}`)
        .send({ ilan_id: '00000000-0000-4000-8000-000000000000', adet: 1 })
        .expect(403);
      const alici = await rolleGirisYap(app, KullaniciRol.ALICI);
      await api()
        .post('/api/rezervasyonlar/teslim')
        .set('Authorization', `Bearer ${alici.token}`)
        .send({ qr_kodu: 'x' })
        .expect(403);
    });

    it('kurum onayı bekleyen alıcı rezervasyon yapamaz', async () => {
      const { token } = await girisYap(app); // yeni hesap: beklemede
      const { body } = await api()
        .post('/api/rezervasyonlar')
        .set('Authorization', `Bearer ${token}`)
        .send({ ilan_id: '00000000-0000-4000-8000-000000000000', adet: 1 })
        .expect(403);
      expect(body.message).toMatch(/onaylanmadı/);
    });
  });
});
