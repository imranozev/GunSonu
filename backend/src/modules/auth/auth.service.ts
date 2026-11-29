import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { MoreThan, Repository } from 'typeorm';
import { telefonuNormallestir } from '../../common/telefon';
import { Kullanici } from '../kullanici/kullanici.entity';
import { kullaniciGorunumu } from '../kullanici/kullanici-gorunumu';
import { SmsKodu } from './sms-kodu.entity';
import { SmsSaglayici } from './sms-saglayici';

const KOD_SURESI_MS = 5 * 60_000;
const YENIDEN_GONDERME_MS = 60_000;
const SAATLIK_KOD_LIMITI = 5;
const EN_FAZLA_DENEME = 5;

const cokFazla = (mesaj: string) => new HttpException(mesaj, HttpStatus.TOO_MANY_REQUESTS);

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(SmsKodu) private readonly kodlar: Repository<SmsKodu>,
    @InjectRepository(Kullanici) private readonly kullanicilar: Repository<Kullanici>,
    private readonly sms: SmsSaglayici,
    private readonly jwt: JwtService,
  ) {}

  /** POST /auth/sms — telefona 6 haneli kod gönderir. */
  async kodGonder(hamTelefon: unknown): Promise<void> {
    const telefon = telefonuNormallestir(hamTelefon);
    const simdi = Date.now();

    const son = await this.kodlar.findOne({
      where: { telefon },
      order: { olusturulma_zamani: 'DESC' },
    });
    const gecen = son ? simdi - son.olusturulma_zamani.getTime() : Infinity;
    if (gecen < YENIDEN_GONDERME_MS) {
      const kalanSn = Math.ceil((YENIDEN_GONDERME_MS - gecen) / 1000);
      throw cokFazla(`Yeni kod için ${kalanSn} sn bekleyin`);
    }
    const sonSaatte = await this.kodlar.count({
      where: { telefon, olusturulma_zamani: MoreThan(new Date(simdi - 3_600_000)) },
    });
    if (sonSaatte >= SAATLIK_KOD_LIMITI) {
      throw cokFazla('Çok fazla kod istendi, bir saat sonra tekrar deneyin');
    }

    const kod = this.yeniKod();
    await this.kodlar.save(
      this.kodlar.create({
        telefon,
        kod_ozeti: this.ozet(telefon, kod),
        son_gecerlilik: new Date(simdi + KOD_SURESI_MS),
      }),
    );
    await this.sms.gonder(telefon, `GünSonu giriş kodunuz: ${kod}`);
  }

  /** POST /auth/sms/dogrula — kod doğruysa kullanıcıyı (yoksa oluşturup) giriş yaptırır. */
  async dogrula(hamTelefon: unknown, hamKod: unknown) {
    const telefon = telefonuNormallestir(hamTelefon);
    const kod = typeof hamKod === 'string' ? hamKod.trim() : '';
    if (!/^\d{6}$/.test(kod)) throw new BadRequestException('Kod 6 haneli olmalı');

    const kayit = await this.kodlar.findOne({
      where: { telefon, kullanildi_mi: false },
      order: { olusturulma_zamani: 'DESC' },
    });
    if (!kayit || kayit.son_gecerlilik.getTime() < Date.now()) {
      throw new UnauthorizedException('Kodun süresi doldu, yeni kod isteyin');
    }
    if (kayit.deneme_sayisi >= EN_FAZLA_DENEME) {
      throw cokFazla('Çok fazla hatalı deneme, yeni kod isteyin');
    }
    if (!this.esit(this.ozet(telefon, kod), kayit.kod_ozeti)) {
      await this.kodlar.increment({ id: kayit.id }, 'deneme_sayisi', 1);
      throw new UnauthorizedException('Kod hatalı');
    }
    // Aynı kod eşzamanlı iki istekle kullanılamasın
    const kullanim = await this.kodlar.update(
      { id: kayit.id, kullanildi_mi: false },
      { kullanildi_mi: true },
    );
    if (!kullanim.affected) throw new UnauthorizedException('Kod zaten kullanıldı');

    const kullanici = await this.kullaniciyiBulVeyaOlustur(telefon);
    const token = await this.jwt.signAsync({ sub: kullanici.id, rol: kullanici.rol });
    return { token, kullanici: kullaniciGorunumu(kullanici) };
  }

  // İlk girişte alıcı hesabı açılır; kurum onaylayana kadar rezervasyon yapamaz.
  private async kullaniciyiBulVeyaOlustur(telefon: string): Promise<Kullanici> {
    await this.kullanicilar
      .createQueryBuilder()
      .insert()
      .values({ telefon, ad_soyad: '' })
      .orIgnore() // eşzamanlı ilk girişte telefon UNIQUE çakışmasını yut
      .execute();
    return this.kullanicilar.findOneOrFail({ where: { telefon } });
  }

  private yeniKod(): string {
    // Geliştirmede sabit kod (ör. 123456) kullanılabilir; yalnızca sahte sağlayıcıda geçerli
    const sabit = process.env.SMS_SAHTE_KOD;
    if (sabit && (process.env.SMS_SAGLAYICI ?? 'sahte') === 'sahte') return sabit;
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  private ozet(telefon: string, kod: string): string {
    return createHmac('sha256', process.env.JWT_SECRET ?? '')
      .update(`${telefon}:${kod}`)
      .digest('hex');
  }

  private esit(a: string, b: string): boolean {
    return a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
  }
}
