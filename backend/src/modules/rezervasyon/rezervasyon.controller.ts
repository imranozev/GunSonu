import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { KullaniciRol } from '../../common/enums';
import { HataYaniti } from '../../common/hata.dto';
import { RezervasyonOlusturIstegi, RezervasyonOzeti, RezervasyonYaniti, TeslimIstegi, TeslimYaniti } from './rezervasyon.dto';
import { KullaniciId } from '../../common/kullanici-id.decorator';
import { Roller } from '../../common/yetki';
import { RezervasyonService } from './rezervasyon.service';

@ApiTags('Rezervasyonlar')
@ApiBearerAuth()
@Controller('rezervasyonlar')
export class RezervasyonController {
  constructor(private readonly rezervasyonService: RezervasyonService) {}

  // GET /api/rezervasyonlar/benim
  @Get('benim')
  @Roller(KullaniciRol.ALICI)
  @ApiOperation({ summary: 'Alıcının son 20 rezervasyonu' })
  @ApiOkResponse({ type: [RezervasyonOzeti] })
  benimkiler(@KullaniciId() kullaniciId: string) {
    return this.rezervasyonService.benimkiler(kullaniciId);
  }

  // POST /api/rezervasyonlar { "ilan_id": "...", "adet": 2 }
  @Post()
  @Roller(KullaniciRol.ALICI)
  @ApiOperation({
    summary: 'Ürün ayırtır (stok atomik düşer, 60 dk içinde teslim alınmalı)',
    description: 'Kurallar: onaylı alıcı, askıda değil, günde en fazla 2, aynı ilana bir kez, kişi başı limit.',
  })
  @ApiBody({ type: RezervasyonOlusturIstegi })
  @ApiCreatedResponse({ type: RezervasyonYaniti })
  @ApiResponse({ status: 403, type: HataYaniti, description: 'Onaysız/askıda hesap ya da günlük limit' })
  @ApiResponse({ status: 409, type: HataYaniti, description: 'Tükendi, yayında değil, teslime <15 dk ya da tekrar başvuru' })
  async olustur(
    @KullaniciId() kullaniciId: string,
    @Body('ilan_id', ParseUUIDPipe) ilanId: string,
    @Body('adet', ParseIntPipe) adet: number,
  ) {
    const r = await this.rezervasyonService.olustur(kullaniciId, ilanId, adet);
    return {
      id: r.id,
      ilan_id: r.ilan_id,
      adet: r.adet,
      qr_kodu: r.qr_kodu,
      durum: r.durum,
      son_gecerlilik: r.son_gecerlilik,
    };
  }

  // DELETE /api/rezervasyonlar/:id  (kullanıcı vazgeçti)
  @Delete(':id')
  @Roller(KullaniciRol.ALICI)
  @ApiOperation({ summary: 'Rezervasyonu iptal eder; stok iade edilir, ihlal sayılmaz' })
  @ApiNoContentResponse()
  @ApiResponse({ status: 404, type: HataYaniti })
  @HttpCode(204)
  iptal(
    @KullaniciId() kullaniciId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.rezervasyonService.iptal(kullaniciId, id);
  }

  // POST /api/rezervasyonlar/teslim { "qr_kodu": "..." }  (işletme okutur)
  @Post('teslim')
  @Roller(KullaniciRol.ISLETME)
  @ApiOperation({ summary: 'İşletme QR kodu okutarak teslimi kaydeder (alıcı adı dönmez)' })
  @ApiBody({ type: TeslimIstegi })
  @ApiOkResponse({ type: TeslimYaniti })
  @ApiResponse({ status: 404, type: HataYaniti, description: 'Geçersiz, kullanılmış ya da süresi dolmuş kod' })
  @HttpCode(200)
  teslim(
    @KullaniciId() isletmeSahibiId: string,
    @Body('qr_kodu') qrKodu: unknown,
  ) {
    if (typeof qrKodu !== 'string' || qrKodu.length === 0) {
      throw new BadRequestException('qr_kodu gerekli');
    }
    return this.rezervasyonService.teslimEt(isletmeSahibiId, qrKodu);
  }
}
