import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { HerkeseAcik } from '../../common/yetki';
import { AuthService } from './auth.service';

@Controller('auth')
@HerkeseAcik()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // POST /api/auth/sms { "telefon": "0532 123 45 67" } → 204
  @Post('sms')
  @HttpCode(204)
  async kodGonder(@Body('telefon') telefon: unknown): Promise<void> {
    await this.authService.kodGonder(telefon);
  }

  // POST /api/auth/sms/dogrula { "telefon": "...", "kod": "123456" } → { token, kullanici }
  @Post('sms/dogrula')
  @HttpCode(200)
  dogrula(@Body('telefon') telefon: unknown, @Body('kod') kod: unknown) {
    return this.authService.dogrula(telefon, kod);
  }
}
