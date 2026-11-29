import { BadRequestException, Body, ConflictException, Controller, Get, Post } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Repository } from 'typeorm';
import { IsletmeTuru } from '../../common/enums';
import { HataYaniti } from '../../common/hata.dto';
import { KullaniciId } from '../../common/kullanici-id.decorator';
import { IsletmeBasvuruIstegi, IsletmeYaniti } from './isletme.dto';
import { Isletme } from './isletme.entity';
import { isletmeGorunumu } from './isletme-gorunumu';

// Türkiye'yi kabaca çevreleyen kutu: yanlışlıkla ters girilen enlem/boylamı yakalar
const TR = { enlem: [35.8, 42.2], boylam: [25.6, 44.9] };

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
}
