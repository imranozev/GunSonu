import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Isletme } from './isletme.entity';
import { IsletmeController } from './isletme.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Isletme])],
  controllers: [IsletmeController],
  exports: [TypeOrmModule],
})
export class IsletmeModule {}
