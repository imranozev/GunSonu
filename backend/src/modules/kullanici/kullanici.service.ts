import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RezervasyonDurumu } from '../../common/enums';
import { Kullanici } from './kullanici.entity';
import { kullaniciGorunumu } from './kullanici-gorunumu';

const EN_FAZLA_SAYFA_BOYUTU = 50;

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

  async rezervasyonGecmisi(id: string, sorgu: { sayfa?: string; adet?: string; durum?: string }) {
    const sayfa = Number(sorgu.sayfa ?? 1);
    const adet = Number(sorgu.adet ?? 20);
    if (!Number.isInteger(sayfa) || sayfa < 1) throw new BadRequestException('sayfa 1 veya büyük olmalı');
    if (!Number.isInteger(adet) || adet < 1 || adet > EN_FAZLA_SAYFA_BOYUTU) {
      throw new BadRequestException(`adet 1-${EN_FAZLA_SAYFA_BOYUTU} arasında olmalı`);
    }
    const durum = sorgu.durum ?? null;
    if (durum !== null && !Object.values(RezervasyonDurumu).includes(durum as RezervasyonDurumu)) {
      throw new BadRequestException(
        `durum şunlardan biri olmalı: ${Object.values(RezervasyonDurumu).join(', ')}`,
      );
    }

    const [{ toplam }] = await this.kullanicilar.query(GECMIS_SAYI_SQL, [id, durum]);
    const kayitlar = await this.kullanicilar.query(GECMIS_SQL, [id, durum, adet, (sayfa - 1) * adet]);
    return { toplam, sayfa, adet, kayitlar };
  }
}
