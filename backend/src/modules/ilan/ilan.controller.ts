import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  ParseFloatPipe,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { KullaniciRol } from '../../common/enums';
import { KullaniciId } from '../../common/kullanici-id.decorator';
import { HerkeseAcik, Roller } from '../../common/yetki';
import { IlanService } from './ilan.service';
import { YakinIlan } from './yakin-ilan';

const EN_KUCUK_YARICAP = 100;
const EN_BUYUK_YARICAP = 10_000;

@Controller('ilanlar')
export class IlanController {
  constructor(private readonly ilanService: IlanService) {}

  // GET /api/ilanlar/yakin?enlem=41.039&boylam=28.856&yaricap=3000
  @Get('yakin')
  @HerkeseAcik()
  yakindakiler(
    @Query('enlem', ParseFloatPipe) enlem: number,
    @Query('boylam', ParseFloatPipe) boylam: number,
    @Query('yaricap', new DefaultValuePipe(3000), ParseIntPipe) yaricap: number,
  ): Promise<YakinIlan[]> {
    if (enlem < -90 || enlem > 90 || boylam < -180 || boylam > 180) {
      throw new BadRequestException('Geçersiz koordinat');
    }
    if (yaricap < EN_KUCUK_YARICAP || yaricap > EN_BUYUK_YARICAP) {
      throw new BadRequestException(
        `yaricap ${EN_KUCUK_YARICAP}-${EN_BUYUK_YARICAP} metre arasında olmalı`,
      );
    }
    return this.ilanService.yakindakiIlanlar(enlem, boylam, yaricap);
  }

  // POST /api/ilanlar  (işletme; kural motorundan geçerse yayınlanır)
  @Post()
  @Roller(KullaniciRol.ISLETME)
  async olustur(
    @KullaniciId() kullaniciId: string,
    @Body() govde: Record<string, unknown>,
  ) {
    const ilan = await this.ilanService.olustur(kullaniciId, govde ?? {});
    return {
      id: ilan.id,
      urun_adi: ilan.urun_adi,
      kategori: ilan.kategori,
      toplam_adet: ilan.toplam_adet,
      kalan_adet: ilan.kalan_adet,
      son_tuketim_tarihi: ilan.son_tuketim_tarihi,
      teslim_baslangic: ilan.teslim_baslangic,
      teslim_bitis: ilan.teslim_bitis,
    };
  }
}
