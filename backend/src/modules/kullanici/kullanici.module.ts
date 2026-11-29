import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Kullanici } from './kullanici.entity';
import { KullaniciController } from './kullanici.controller';
import { KullaniciService } from './kullanici.service';

@Module({
  imports: [TypeOrmModule.forFeature([Kullanici])],
  controllers: [KullaniciController],
  providers: [KullaniciService],
  exports: [TypeOrmModule],
})
export class KullaniciModule {}
