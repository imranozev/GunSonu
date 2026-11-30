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
import { ApiBearerAuth, ApiBody, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { KullaniciRol } from '../../common/enums';
import { HataYaniti } from '../../common/hata.dto';
import { IsletmeIlanlariYaniti, IlanOlusturIstegi, IlanYaniti, YakinIlanYaniti } from './ilan.dto';
import { KullaniciId } from '../../common/kullanici-id.decorator';
import { HerkeseAcik, Roller } from '../../common/yetki';
import { IlanService } from './ilan.service';
import { YakinIlan } from './yakin-ilan';

const EN_KUCUK_YARICAP = 100;
const EN_BUYUK_YARICAP = 10_000;

@ApiTags('İlanlar')
@Controller('ilanlar')
export class IlanController {
  constructor(private readonly ilanService: IlanService) {}

  // GET /api/ilanlar/yakin?enlem=41.039&boylam=28.856&yaricap=3000
  @Get('yakin')
  @HerkeseAcik()
  @ApiOperation({
    summary: 'Konuma yakın ilanlar (giriş gerekmez)',
    description:
      'Yalnızca onaylı işletmelerin, stoğu olan, son tüketim tarihi geçmemiş ve teslimine en az 15 dk kalan ilanları; mesafeye göre sıralı, en fazla 50.',
  })
  @ApiQuery({ name: 'enlem', example: 41.039 })
  @ApiQuery({ name: 'boylam', example: 28.8567 })
  @ApiQuery({ name: 'yaricap', required: false, example: 3000, description: 'Metre, 100–10000' })
  @ApiOkResponse({ type: [YakinIlanYaniti] })
  @ApiResponse({ status: 400, type: HataYaniti })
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

  // GET /api/ilanlar/benim?sayfa=1&adet=20  (işletme)
  @Get('benim')
  @Roller(KullaniciRol.ISLETME)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'İşletmenin kendi ilanları (yeniden eskiye): durum, bekleyen ve teslim edilen adet' })
  @ApiQuery({ name: 'sayfa', required: false })
  @ApiQuery({ name: 'adet', required: false })
  @ApiOkResponse({ type: IsletmeIlanlariYaniti })
  benim(@KullaniciId() sahipId: string, @Query() sorgu: { sayfa?: string; adet?: string }) {
    return this.ilanService.benim(sahipId, sorgu);
  }

  // POST /api/ilanlar  (işletme; kural motorundan geçerse yayınlanır)
  @Post()
  @Roller(KullaniciRol.ISLETME)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'İşletme gün sonu ilanı verir (kural motorundan geçerse yayınlanır)' })
  @ApiBody({ type: IlanOlusturIstegi })
  @ApiCreatedResponse({ type: IlanYaniti })
  @ApiResponse({ status: 400, type: HataYaniti, description: 'Kurallara uymuyor; `hatalar` listesi döner' })
  @ApiResponse({ status: 403, type: HataYaniti, description: 'İşletme değil ya da onaylı işletmesi yok' })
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
