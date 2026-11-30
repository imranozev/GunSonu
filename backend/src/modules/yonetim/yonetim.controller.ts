import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { DogrulamaDurumu, KullaniciRol } from '../../common/enums';
import { HataYaniti } from '../../common/hata.dto';
import { KullaniciId } from '../../common/kullanici-id.decorator';
import { Roller } from '../../common/yetki';
import { KullaniciYaniti } from '../kullanici/kullanici.dto';
import { IlanKaldirmaYaniti, IsletmeOnayIstegi, KullaniciYonetimIstegi, YonetimOzeti } from './yonetim.dto';
import { YonetimService } from './yonetim.service';

type Sorgu = Record<string, string | undefined>;

@ApiTags('Yönetim (yalnızca yönetici)')
@ApiBearerAuth()
@ApiResponse({ status: 403, type: HataYaniti, description: 'Yönetici değil' })
@Roller(KullaniciRol.YONETICI)
@Controller('yonetim')
export class YonetimController {
  constructor(private readonly yonetim: YonetimService) {}

  @Get('ozet')
  @ApiOperation({ summary: 'Panel özeti: bekleyen onaylar ve sayılar' })
  @ApiOkResponse({ type: YonetimOzeti })
  ozet() {
    return this.yonetim.ozet();
  }

  @Get('kullanicilar')
  @ApiOperation({ summary: 'Kullanıcı listesi → { toplam, sayfa, adet, kayitlar }' })
  @ApiQuery({ name: 'dogrulama', required: false, enum: DogrulamaDurumu })
  @ApiQuery({ name: 'rol', required: false, enum: KullaniciRol })
  @ApiQuery({ name: 'ara', required: false, description: 'Ad soyad ya da telefon' })
  @ApiQuery({ name: 'basvuru', required: false, enum: ['var', 'yok'], description: 'İhtiyaç sahibi başvurusu yapmış mı' })
  @ApiQuery({ name: 'sayfa', required: false })
  @ApiQuery({ name: 'adet', required: false })
  kullanicilar(@Query() sorgu: Sorgu) {
    return this.yonetim.kullanicilar(sorgu);
  }

  @Patch('kullanicilar/:id')
  @ApiOperation({ summary: 'Kurum onayı, askıya alma/kaldırma, rol (başvurusu olmayan alıcı onaylanamaz: 409)' })
  @ApiResponse({ status: 409, type: HataYaniti, description: 'Başvurusu olmayan alıcı onaylanamaz' })
  @ApiBody({ type: KullaniciYonetimIstegi })
  @ApiOkResponse({ type: KullaniciYaniti })
  kullaniciGuncelle(
    @KullaniciId() yoneticiId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() govde: Record<string, unknown>,
  ) {
    return this.yonetim.kullaniciGuncelle(yoneticiId, id, govde ?? {});
  }

  @Get('isletmeler')
  @ApiOperation({ summary: 'İşletmeler (önce onay bekleyenler) → { toplam, sayfa, adet, kayitlar }' })
  @ApiQuery({ name: 'onayli', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'sayfa', required: false })
  @ApiQuery({ name: 'adet', required: false })
  isletmeler(@Query() sorgu: Sorgu) {
    return this.yonetim.isletmeler(sorgu);
  }

  @Patch('isletmeler/:id')
  @ApiOperation({ summary: 'İşletme onayı (onaylanınca sahibi işletme rolüne geçer)' })
  @ApiBody({ type: IsletmeOnayIstegi })
  isletmeOnayla(@Param('id', ParseUUIDPipe) id: string, @Body('onayli_mi') onayli: unknown) {
    return this.yonetim.isletmeOnayla(id, onayli);
  }

  @Get('ilanlar')
  @ApiOperation({ summary: 'İlanlar → { toplam, sayfa, adet, kayitlar }' })
  @ApiQuery({ name: 'durum', required: false, enum: ['aktif', 'kaldirilan', 'tumu'] })
  @ApiQuery({ name: 'sayfa', required: false })
  @ApiQuery({ name: 'adet', required: false })
  ilanlar(@Query() sorgu: Sorgu) {
    return this.yonetim.ilanlar(sorgu);
  }

  @Post('ilanlar/:id/kaldir')
  @HttpCode(200)
  @ApiOperation({ summary: 'İlanı yayından kaldırır; bekleyen rezervasyonlar ihlalsiz iptal edilir' })
  @ApiOkResponse({ type: IlanKaldirmaYaniti })
  ilanKaldir(@Param('id', ParseUUIDPipe) id: string) {
    return this.yonetim.ilanKaldir(id);
  }

  @Get('sikayetler')
  @ApiOperation({
    summary: 'Şikâyetler (önce yeni) → { toplam, sayfa, adet, kayitlar }',
    description: 'Her kayıtta işletmenin toplam şikâyet sayısı da var; gerekirse işletme onayı kaldırılır.',
  })
  @ApiQuery({ name: 'durum', required: false, enum: ['acik', 'incelendi', 'tumu'] })
  @ApiQuery({ name: 'sayfa', required: false })
  @ApiQuery({ name: 'adet', required: false })
  sikayetler(@Query() sorgu: Sorgu) {
    return this.yonetim.sikayetler(sorgu);
  }

  @Post('sikayetler/:id/incelendi')
  @HttpCode(200)
  @ApiOperation({ summary: 'Şikâyeti incelendi olarak kapatır' })
  sikayetIncelendi(@Param('id', ParseUUIDPipe) id: string) {
    return this.yonetim.sikayetIncelendi(id);
  }
}
