import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Kullanici } from './kullanici.entity';
import { KullaniciController } from './kullanici.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Kullanici])],
  controllers: [KullaniciController],
  exports: [TypeOrmModule],
})
export class KullaniciModule {}
