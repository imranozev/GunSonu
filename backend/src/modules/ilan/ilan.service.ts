import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { KullaniciRol } from '../../common/enums';
import { Isletme } from '../isletme/isletme.entity';
import { Kullanici } from '../kullanici/kullanici.entity';
import { Ilan } from './ilan.entity';
import { REZERVASYON_KURALLARI } from '../rezervasyon/rezervasyon.kurallari';
import { ilanKurallariniDenetle } from './ilan.kurallari';
import { sayfalama } from '../../common/sayfalama';
import { YakinIlan } from './yakin-ilan';
import { SQL_BUGUN } from '../../common/zaman';

const YAKIN_ILAN_LIMITI = 50;

// $1 boylam, $2 enlem (ST_MakePoint sırası: x=boylam, y=enlem), $3 yarıçap (m), $4 limit,
// $5 en az teslim süresi (dk): ayırtılamayacak ilanlar haritada gösterilmez.
// ST_DWithin geography üzerinde isletme.konum GiST indeksini kullanır.
const YAKIN_ILANLAR_SQL = `
  WITH ben AS (
    SELECT ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography AS nokta
  )
  SELECT
    i.id,
    i.urun_adi,
    i.kategori,
    i.kalan_adet,
    i.kisi_basi_limit,
    i.son_tuketim_tarihi::text AS son_tuketim_tarihi,
    i.teslim_baslangic,
    i.teslim_bitis,
    s.id AS isletme_id,
    s.ad AS isletme_adi,
    s.adres,
    ST_AsGeoJSON(s.konum)::json AS konum,
    ROUND(ST_Distance(s.konum, ben.nokta))::int AS mesafe
  FROM ilan i
  JOIN isletme s ON s.id = i.isletme_id
  CROSS JOIN ben
  WHERE s.onayli_mi
    AND ST_DWithin(s.konum, ben.nokta, $3)
    AND i.kalan_adet > 0
    AND i.kaldirilma_zamani IS NULL
    AND i.teslim_bitis > now() + make_interval(mins => $5)
    AND i.son_tuketim_tarihi >= ${SQL_BUGUN}
  ORDER BY mesafe
  LIMIT $4
`;

const ISLETME_ILANLARI_SQL = `
  SELECT i.id, i.urun_adi, i.kategori, i.toplam_adet, i.kalan_adet,
         i.son_tuketim_tarihi::text AS son_tuketim_tarihi, i.teslim_baslangic, i.teslim_bitis,
         s.ad AS isletme_adi,
         CASE WHEN i.kaldirilma_zamani IS NOT NULL THEN 'kaldirildi'
              WHEN i.teslim_bitis <= now() THEN 'bitti'
              WHEN i.kalan_adet = 0 THEN 'tukendi'
              ELSE 'yayinda' END AS durum,
         coalesce(sum(r.adet) FILTER (WHERE r.durum = 'bekliyor'), 0)::int AS bekleyen_adet,
         coalesce(sum(r.adet) FILTER (WHERE r.durum = 'teslim'), 0)::int AS teslim_edilen_adet
  FROM ilan i
  JOIN isletme s ON s.id = i.isletme_id
  LEFT JOIN rezervasyon r ON r.ilan_id = i.id
  WHERE s.sahip_id = $1
  GROUP BY i.id, s.ad
  ORDER BY i.olusturulma_zamani DESC
  LIMIT $2 OFFSET $3
`;

@Injectable()
export class IlanService {
  constructor(
    @InjectRepository(Ilan) private readonly ilanRepo: Repository<Ilan>,
  ) {}

  yakindakiIlanlar(
    enlem: number,
    boylam: number,
    yaricapMetre: number,
  ): Promise<YakinIlan[]> {
    return this.ilanRepo.query(YAKIN_ILANLAR_SQL, [
      boylam,
      enlem,
      yaricapMetre,
      YAKIN_ILAN_LIMITI,
      REZERVASYON_KURALLARI.enAzTeslimSuresiDk,
    ]);
  }

  /** İşletme sahibinin yeni ilanı: kural motorundan geçerse yayınlanır. */
  async olustur(
    kullaniciId: string,
    govde: Record<string, unknown>,
  ): Promise<Ilan> {
    const m = this.ilanRepo.manager;
    const kullanici = await m.findOne(Kullanici, { where: { id: kullaniciId } });
    if (!kullanici || kullanici.rol !== KullaniciRol.ISLETME) {
      throw new ForbiddenException('Yalnızca işletme hesapları ilan verebilir');
    }
    const isletme = await m.findOne(Isletme, {
      where: { sahip_id: kullaniciId, onayli_mi: true },
      order: { olusturulma_zamani: 'ASC' },
    });
    if (!isletme) {
      throw new ForbiddenException('Onaylı bir işletmeniz yok');
    }

    const denetim = ilanKurallariniDenetle(govde, new Date(), isletme.kapanis_saati);
    if (!denetim.gecerli) {
      throw new BadRequestException({ message: 'İlan kurallara uymuyor', hatalar: denetim.hatalar });
    }

    return this.ilanRepo.save(
      this.ilanRepo.create({
        ...denetim.ilan,
        isletme_id: isletme.id,
        kalan_adet: denetim.ilan.toplam_adet,
        uygunluk_beyani: true,
      }),
    );
  }

  /** İşletme sahibinin ilanları: durum, bekleyen ve teslim edilen adetle. */
  async benim(sahipId: string, sorgu: { sayfa?: string; adet?: string }) {
    const { sayfa, adet, atla } = sayfalama(sorgu);
    const [{ toplam }] = await this.ilanRepo.query(
      `SELECT count(*)::int AS toplam FROM ilan i JOIN isletme s ON s.id = i.isletme_id WHERE s.sahip_id = $1`,
      [sahipId],
    );
    const kayitlar = await this.ilanRepo.query(ISLETME_ILANLARI_SQL, [sahipId, adet, atla]);
    return { toplam, sayfa, adet, kayitlar };
  }
}
