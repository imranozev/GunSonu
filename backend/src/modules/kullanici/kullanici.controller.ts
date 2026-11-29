import { Body, Controller, Get, Patch, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RezervasyonDurumu } from '../../common/enums';
import { HataYaniti } from '../../common/hata.dto';
import { KullaniciId } from '../../common/kullanici-id.decorator';
import { KullaniciGuncelleIstegi, KullaniciYaniti, RezervasyonGecmisiYaniti } from './kullanici.dto';
import { KullaniciService } from './kullanici.service';

@ApiTags('Kullanıcı')
@ApiBearerAuth()
@Controller('kullanicilar')
export class KullaniciController {
  constructor(private readonly kullaniciService: KullaniciService) {}

  // GET /api/kullanicilar/ben → giriş yapan kullanıcı
  @Get('ben')
  @ApiOperation({ summary: 'Giriş yapan kullanıcı' })
  @ApiOkResponse({ type: KullaniciYaniti })
  ben(@KullaniciId() id: string) {
    return this.kullaniciService.ben(id);
  }

  // PATCH /api/kullanicilar/ben { "ad_soyad": "..." }
  @Patch('ben')
  @ApiOperation({ summary: 'Profil güncelleme (yalnızca ad soyad; telefon değiştirilemez)' })
  @ApiBody({ type: KullaniciGuncelleIstegi })
  @ApiOkResponse({ type: KullaniciYaniti })
  @ApiResponse({ status: 400, type: HataYaniti })
  guncelle(@KullaniciId() id: string, @Body() govde: Record<string, unknown>) {
    return this.kullaniciService.guncelle(id, govde ?? {});
  }

  // GET /api/kullanicilar/ben/rezervasyonlar?sayfa=1&adet=20&durum=teslim
  @Get('ben/rezervasyonlar')
  @ApiOperation({ summary: 'Geçmiş rezervasyonlar (yeniden eskiye, sayfalı)' })
  @ApiQuery({ name: 'sayfa', required: false, example: 1 })
  @ApiQuery({ name: 'adet', required: false, example: 20, description: '1–50' })
  @ApiQuery({ name: 'durum', required: false, enum: RezervasyonDurumu })
  @ApiOkResponse({ type: RezervasyonGecmisiYaniti })
  @ApiResponse({ status: 400, type: HataYaniti })
  rezervasyonlar(
    @KullaniciId() id: string,
    @Query() sorgu: { sayfa?: string; adet?: string; durum?: string },
  ) {
    return this.kullaniciService.rezervasyonGecmisi(id, sorgu);
  }
}
