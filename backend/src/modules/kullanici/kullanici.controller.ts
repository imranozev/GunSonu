import { Controller, Get, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { KullaniciId } from '../../common/kullanici-id.decorator';
import { Kullanici } from './kullanici.entity';
import { kullaniciGorunumu } from './kullanici-gorunumu';

@Controller('kullanicilar')
export class KullaniciController {
  constructor(
    @InjectRepository(Kullanici) private readonly kullanicilar: Repository<Kullanici>,
  ) {}

  // GET /api/kullanicilar/ben → giriş yapan kullanıcı
  @Get('ben')
  async ben(@KullaniciId() id: string) {
    const kullanici = await this.kullanicilar.findOne({ where: { id } });
    if (!kullanici) throw new NotFoundException('Kullanıcı bulunamadı');
    return kullaniciGorunumu(kullanici);
  }
}
