import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DogrulamaDurumu, RezervasyonDurumu } from '../../common/enums';
import { basvuruEngeli, basvuruyuDenetle } from './basvuru.kurallari';
import { Kullanici } from './kullanici.entity';
import { kullaniciGorunumu } from './kullanici-gorunumu';
import { sayfalama } from '../../common/sayfalama';

const GECMIS_SQL = `
  SELECT r.id, r.adet, r.durum, r.olusma_zamani, r.son_gecerlilik, r.teslim_zamani,
         CASE WHEN r.durum = 'bekliyor' THEN r.qr_kodu END AS qr_kodu,
         i.urun_adi, s.ad AS isletme_adi, s.adres
  FROM   rezervasyon r
  JOIN   ilan i ON i.id = r.ilan_id
  JOIN   isletme s ON s.id = i.isletme_id
  WHERE  r.kullanici_id = $1 AND ($2::text IS NULL OR r.durum::text = $2)
  ORDER BY r.olusma_zamani DESC
  LIMIT $3 OFFSET $4
`;

const GECMIS_SAYI_SQL = `
  SELECT count(*)::int AS toplam FROM rezervasyon
  WHERE kullanici_id = $1 AND ($2::text IS NULL OR durum::text = $2)
`;

@Injectable()
export class KullaniciService {
  constructor(
    @InjectRepository(Kullanici) private readonly kullanicilar: Repository<Kullanici>,
  ) {}

  async ben(id: string) {
    const kullanici = await this.kullanicilar.findOne({ where: { id } });
    if (!kullanici) throw new NotFoundException('Kullanıcı bulunamadı');
    return kullaniciGorunumu(kullanici);
  }

  /** Yalnızca ad soyad değişir; telefon SMS doğrulamasıyla bağlı olduğundan değiştirilemez. */
  async guncelle(id: string, govde: Record<string, unknown>) {
    const izinsiz = Object.keys(govde).filter((alan) => alan !== 'ad_soyad');
    if (izinsiz.length > 0) {
      throw new BadRequestException(`Değiştirilemeyen alan: ${izinsiz.join(', ')}`);
    }
    const adSoyad = typeof govde.ad_soyad === 'string' ? govde.ad_soyad.trim().replace(/\s+/g, ' ') : '';
    if (adSoyad.length < 2 || adSoyad.length > 120 || !/^[\p{L} .'-]+$/u.test(adSoyad)) {
      throw new BadRequestException('Ad soyad 2-120 karakter olmalı ve yalnızca harf içermeli');
    }
    await this.kullanicilar.update(id, { ad_soyad: adSoyad });
    return this.ben(id);
  }

  /**
   * İhtiyaç sahibi başvurusu: kurum ve ilçe kaydedilir, durum "beklemede" olur,
   * onayı yönetim panelinden kurum adına yönetici verir. Reddedilen yeniden başvurabilir.
   */
  async basvur(id: string, govde: Record<string, unknown>) {
    const kullanici = await this.kullanicilar.findOne({ where: { id } });
    if (!kullanici) throw new NotFoundException('Kullanıcı bulunamadı');

    const engel = basvuruEngeli(kullanici);
    if (engel) throw new ConflictException(engel);

    const denetim = basvuruyuDenetle(govde);
    if (!denetim.gecerli) throw new BadRequestException(denetim.hatalar.join('; '));

    const { ad_soyad, kurum, ilce, referans_no } = denetim.basvuru;
    await this.kullanicilar.update(id, {
      ad_soyad,
      basvuru_kurumu: kurum,
      basvuru_ilce: ilce,
      basvuru_referans_no: referans_no,
      basvuru_zamani: new Date(),
      dogrulama_durumu: DogrulamaDurumu.BEKLEMEDE,
    });
    return this.ben(id);
  }

  async rezervasyonGecmisi(id: string, sorgu: { sayfa?: string; adet?: string; durum?: string }) {
    const { sayfa, adet, atla } = sayfalama(sorgu);
    const durum = sorgu.durum ?? null;
    if (durum !== null && !Object.values(RezervasyonDurumu).includes(durum as RezervasyonDurumu)) {
      throw new BadRequestException(
        `durum şunlardan biri olmalı: ${Object.values(RezervasyonDurumu).join(', ')}`,
      );
    }

    const [{ toplam }] = await this.kullanicilar.query(GECMIS_SAYI_SQL, [id, durum]);
    const kayitlar = await this.kullanicilar.query(GECMIS_SQL, [id, durum, adet, atla]);
    return { toplam, sayfa, adet, kayitlar };
  }

  /**
   * Yeni ilan bildirimi. Açılınca cihaz token'ı ve ~1 km'ye yuvarlanmış konum saklanır;
   * kapatılınca ikisi de silinir (KVKK: yalnızca gereken veri, gerektiği sürece).
   */
  async bildirimAyarla(id: string, govde: Record<string, unknown>) {
    if (typeof govde.acik !== 'boolean') throw new BadRequestException('acik true ya da false olmalı');
    if (!govde.acik) {
      await this.kullanicilar.update(id, { bildirim_acik: false, bildirim_tokeni: null, bildirim_konumu: null });
      return this.ben(id);
    }
    const token = typeof govde.token === 'string' ? govde.token.trim() : '';
    const enlem = Number(govde.enlem);
    const boylam = Number(govde.boylam);
    if (token.length < 10 || token.length > 512) throw new BadRequestException('Geçerli bir cihaz token\'ı gönderin');
    if (!(Math.abs(enlem) <= 90 && Math.abs(boylam) <= 180)) throw new BadRequestException('Geçerli enlem/boylam gönderin');
    const yuvarla = (x: number) => Math.round(x * 100) / 100;
    await this.kullanicilar.update(id, {
      bildirim_acik: true,
      bildirim_tokeni: token,
      bildirim_konumu: { type: 'Point', coordinates: [yuvarla(boylam), yuvarla(enlem)] },
    });
    return this.ben(id);
  }
}
