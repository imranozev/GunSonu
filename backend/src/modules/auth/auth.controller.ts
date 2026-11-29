import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { HataYaniti } from '../../common/hata.dto';
import { HerkeseAcik } from '../../common/yetki';
import { GirisYaniti, KodDogrulaIstegi, KodGonderIstegi } from './auth.dto';
import { AuthService } from './auth.service';

@ApiTags('Kimlik doğrulama')
@Controller('auth')
@HerkeseAcik()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // POST /api/auth/sms { "telefon": "0532 123 45 67" } → 204
  @Post('sms')
  @HttpCode(204)
  @ApiOperation({ summary: 'Telefona 6 haneli giriş kodu gönderir (60 sn\'de bir, saatte 5)' })
  @ApiBody({ type: KodGonderIstegi })
  @ApiNoContentResponse({ description: 'Kod gönderildi' })
  @ApiResponse({ status: 400, type: HataYaniti, description: 'Geçersiz numara' })
  @ApiResponse({ status: 429, type: HataYaniti, description: 'Çok sık istek' })
  async kodGonder(@Body('telefon') telefon: unknown): Promise<void> {
    await this.authService.kodGonder(telefon);
  }

  // POST /api/auth/sms/dogrula { "telefon": "...", "kod": "123456" } → { token, kullanici }
  @Post('sms/dogrula')
  @HttpCode(200)
  @ApiOperation({ summary: 'Kodu doğrular; hesap yoksa alıcı hesabı açar ve token döner' })
  @ApiBody({ type: KodDogrulaIstegi })
  @ApiOkResponse({ type: GirisYaniti })
  @ApiResponse({ status: 401, type: HataYaniti, description: 'Kod hatalı ya da süresi dolmuş' })
  @ApiResponse({ status: 429, type: HataYaniti, description: '5 hatalı deneme' })
  dogrula(@Body('telefon') telefon: unknown, @Body('kod') kod: unknown) {
    return this.authService.dogrula(telefon, kod);
  }
}
