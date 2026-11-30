import { BadRequestException, Body, ConflictException, Controller, Get, Post, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Repository } from 'typeorm';
import { IsletmeTuru, KullaniciRol } from '../../common/enums';
import { Roller } from '../../common/yetki';
import { istanbulTarihi, SAAT_DILIMI } from '../../common/zaman';
import { HataYaniti } from '../../common/hata.dto';
import { KullaniciId } from '../../common/kullanici-id.decorator';
import { AylikRapor, IsletmeBasvuruIstegi, IsletmeYaniti } from './isletme.dto';
import { Isletme } from './isletme.entity';
import { isletmeGorunumu } from './isletme-gorunumu';

// Türkiye'yi kabaca çevreleyen kutu: yanlışlıkla ters girilen enlem/boylamı yakalar
const TR = { enlem: [35.8, 42.2], boylam: [25.6, 44.9] };

// Ay sınırları İstanbul saatine göre; ilanlar verildiği aya sayılır.
const AYLIK_RAPOR_SQL = `
  WITH ay AS (
    SELECT ($2::date)::timestamp AT TIME ZONE '${SAAT_DILIMI}' AS bas,
           (($2::date) + interval '1 month')::timestamp AT TIME ZONE '${SAAT_DILIMI}' AS son
  ),
  ilanlar AS (
    SELECT i.* FROM ilan i JOIN isletme s ON s.id = i.isletme_id, ay
    WHERE s.sahip_id = $1 AND i.olusturulma_zamani >= ay.bas AND i.olusturulma_zamani < ay.son
  ),
  rez AS (SELECT r.* FROM rezervasyon r JOIN ilanlar i ON i.id = r.ilan_id)
  SELECT
    (SELECT count(*) FROM ilanlar)::int AS ilan_sayisi,
    (SELECT coalesce(sum(toplam_adet), 0) FROM ilanlar)::int AS paylasilan_urun,
    (SELECT coalesce(sum(adet), 0) FROM rez WHERE durum = 'teslim')::int AS teslim_edilen_urun,
    (SELECT coalesce(sum(adet), 0) FROM rez WHERE durum = 'suresi_doldu')::int AS gelinmeyen_urun,
    (SELECT coalesce(sum(kalan_adet), 0) FROM ilanlar WHERE teslim_bitis <= now() OR kaldirilma_zamani IS NOT NULL)::int AS kalan_urun,
    (SELECT round(avg(d.puan)::numeric, 1)::float FROM degerlendirme d JOIN rez ON rez.id = d.rezervasyon_id WHERE NOT d.sikayet_mi) AS ortalama_puan,
    (SELECT count(*) FROM degerlendirme d JOIN rez ON rez.id = d.rezervasyon_id WHERE d.sikayet_mi)::int AS sikayet_sayisi
`;

@ApiTags('İşletme')
@ApiBearerAuth()
@Controller('isletmeler')
export class IsletmeController {
  constructor(@InjectRepository(Isletme) private readonly isletmeler: Repository<Isletme>) {}

  // POST /api/isletmeler → başvuru; yönetici onaylayınca yayına girer
  @Post()
  @ApiOperation({
    summary: 'İşletme başvurusu (giriş yapmış herkes)',
    description: 'Onaylanana kadar ilan verilemez. Aynı anda yalnızca bir bekleyen başvuru olabilir.',
  })
  @ApiBody({ type: IsletmeBasvuruIstegi })
  @ApiCreatedResponse({ type: IsletmeYaniti })
  @ApiResponse({ status: 400, type: HataYaniti })
  @ApiResponse({ status: 409, type: HataYaniti, description: 'Bekleyen başvuru zaten var' })
  async basvur(@KullaniciId() sahipId: string, @Body() govde: Record<string, unknown>) {
    const ad = typeof govde.ad === 'string' ? govde.ad.trim() : '';
    const adres = typeof govde.adres === 'string' ? govde.adres.trim() : '';
    const tur = govde.tur as IsletmeTuru;
    const enlem = Number(govde.enlem);
    const boylam = Number(govde.boylam);
    const kapanis = String(govde.kapanis_saati ?? '');

    const hatalar: string[] = [];
    if (ad.length < 2 || ad.length > 120) hatalar.push('İşletme adı 2-120 karakter olmalı');
    if (!Object.values(IsletmeTuru).includes(tur)) {
      hatalar.push(`tur şunlardan biri olmalı: ${Object.values(IsletmeTuru).join(', ')}`);
    }
    if (adres.length < 5 || adres.length > 300) hatalar.push('Adres 5-300 karakter olmalı');
    if (!(enlem >= TR.enlem[0] && enlem <= TR.enlem[1] && boylam >= TR.boylam[0] && boylam <= TR.boylam[1])) {
      hatalar.push('Konum Türkiye sınırları içinde olmalı (enlem/boylam ters girilmiş olabilir)');
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(kapanis)) hatalar.push('Kapanış saati SS:DD biçiminde olmalı');
    if (hatalar.length) throw new BadRequestException({ message: hatalar[0], hatalar });

    const bekleyen = await this.isletmeler.count({ where: { sahip_id: sahipId, onayli_mi: false } });
    if (bekleyen > 0) throw new ConflictException('Onay bekleyen bir başvurunuz zaten var');

    const isletme = await this.isletmeler.save(
      this.isletmeler.create({
        sahip_id: sahipId,
        ad,
        tur,
        adres,
        konum: { type: 'Point', coordinates: [boylam, enlem] },
        kapanis_saati: kapanis,
        onayli_mi: false,
      }),
    );
    return isletmeGorunumu(isletme);
  }

  // GET /api/isletmeler/benim
  @Get('benim')
  @ApiOperation({ summary: 'Kullanıcının işletmeleri ve başvuru durumları' })
  @ApiOkResponse({ type: [IsletmeYaniti] })
  async benim(@KullaniciId() sahipId: string) {
    const liste = await this.isletmeler.find({
      where: { sahip_id: sahipId },
      order: { olusturulma_zamani: 'DESC' },
    });
    return liste.map(isletmeGorunumu);
  }

  // GET /api/isletmeler/benim/rapor?ay=2026-11  (işletme; varsayılan bu ay)
  @Get('benim/rapor')
  @Roller(KullaniciRol.ISLETME)
  @ApiOperation({ summary: 'Aylık israf ve bağış raporu (işletmenin tüm şubeleri)' })
  @ApiQuery({ name: 'ay', required: false, example: '2026-11', description: 'YYYY-AA; varsayılan bu ay' })
  @ApiOkResponse({ type: AylikRapor })
  @ApiResponse({ status: 400, type: HataYaniti })
  async rapor(@KullaniciId() sahipId: string, @Query('ay') hamAy?: string) {
    const ay = hamAy ?? istanbulTarihi().slice(0, 7);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ay)) throw new BadRequestException('ay YYYY-AA biçiminde olmalı');
    const [satir] = await this.isletmeler.query(AYLIK_RAPOR_SQL, [sahipId, `${ay}-01`]);
    const paylasilan: number = satir.paylasilan_urun;
    return {
      ay,
      ...satir,
      kurtarma_orani: paylasilan ? Math.round((satir.teslim_edilen_urun / paylasilan) * 1000) / 10 : 0,
    };
  }
}
