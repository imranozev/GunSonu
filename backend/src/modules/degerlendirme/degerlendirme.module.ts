import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Degerlendirme } from './degerlendirme.entity';
import { DegerlendirmeController } from './degerlendirme.controller';
import { Rezervasyon } from '../rezervasyon/rezervasyon.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Degerlendirme, Rezervasyon])],
  controllers: [DegerlendirmeController],
  exports: [TypeOrmModule],
})
export class DegerlendirmeModule {}
