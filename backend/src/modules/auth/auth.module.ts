import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtSignOptions } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Kullanici } from '../kullanici/kullanici.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { KimlikGuard } from './kimlik.guard';
import { SmsKodu } from './sms-kodu.entity';
import { NetgsmSmsSaglayici, SahteSmsSaglayici, SmsSaglayici } from './sms-saglayici';

@Module({
  imports: [
    TypeOrmModule.forFeature([SmsKodu, Kullanici]),
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret || secret.length < 32) {
          throw new Error('JWT_SECRET en az 32 karakter olmalı (.env)');
        }
        const expiresIn = (process.env.JWT_SURESI ?? '7d') as JwtSignOptions['expiresIn'];
        return { secret, signOptions: { expiresIn } };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    {
      provide: SmsSaglayici,
      useFactory: () => {
        const saglayici = process.env.SMS_SAGLAYICI ?? 'sahte';
        if (saglayici === 'netgsm') {
          const { NETGSM_KULLANICI: kullanici, NETGSM_SIFRE: sifre, NETGSM_BASLIK: baslik } = process.env;
          if (!kullanici || !sifre || !baslik) {
            throw new Error('SMS_SAGLAYICI=netgsm için NETGSM_KULLANICI, NETGSM_SIFRE ve NETGSM_BASLIK gerekli');
          }
          return new NetgsmSmsSaglayici({ kullanici, sifre, baslik });
        }
        if (saglayici !== 'sahte') throw new Error(`Bilinmeyen SMS_SAGLAYICI: ${saglayici}`);
        if (process.env.NODE_ENV === 'production') {
          throw new Error('Üretimde sahte SMS sağlayıcısı kullanılamaz');
        }
        return new SahteSmsSaglayici();
      },
    },
    { provide: APP_GUARD, useClass: KimlikGuard },
  ],
  exports: [SmsSaglayici],
})
export class AuthModule {}
