import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { KullaniciModule } from './modules/kullanici/kullanici.module';
import { IsletmeModule } from './modules/isletme/isletme.module';
import { IlanModule } from './modules/ilan/ilan.module';
import { RezervasyonModule } from './modules/rezervasyon/rezervasyon.module';
import { DegerlendirmeModule } from './modules/degerlendirme/degerlendirme.module';
import { RedisModule } from './redis/redis.module';
import { AuthModule } from './modules/auth/auth.module';
import { YonetimModule } from './modules/yonetim/yonetim.module';
import { BildirimModule } from './modules/bildirim/bildirim.module';
import { veritabaniAyarlari } from './database/veritabani-ayarlari';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      // ConfigModule .env'i process.env'e yükledikten sonra okunur
      useFactory: () => ({ ...veritabaniAyarlari(), autoLoadEntities: true }),
    }),
    RedisModule,
    AuthModule,
    BildirimModule,
    KullaniciModule,
    IsletmeModule,
    IlanModule,
    RezervasyonModule,
    DegerlendirmeModule,
    YonetimModule,
  ],
})
export class AppModule {}
