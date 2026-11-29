import { Module } from '@nestjs/common';
import { YonetimController } from './yonetim.controller';
import { YonetimService } from './yonetim.service';

@Module({
  controllers: [YonetimController],
  providers: [YonetimService],
})
export class YonetimModule {}
