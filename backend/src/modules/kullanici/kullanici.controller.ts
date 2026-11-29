import { Controller, Get, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { KullaniciId } from '../../common/kullanici-id.decorator';
import { KullaniciYaniti } from './kullanici.dto';
import { Kullanici } from './kullanici.entity';
import { kullaniciGorunumu } from './kullanici-gorunumu';

@ApiTags('Kullanıcı')
@ApiBearerAuth()
@Controller('kullanicilar')
export class KullaniciController {
  constructor(
    @InjectRepository(Kullanici) private readonly kullanicilar: Repository<Kullanici>,
  ) {}

  // GET /api/kullanicilar/ben → giriş yapan kullanıcı
  @Get('ben')
  @ApiOperation({ summary: 'Giriş yapan kullanıcı' })
  @ApiOkResponse({ type: KullaniciYaniti })
  async ben(@KullaniciId() id: string) {
    const kullanici = await this.kullanicilar.findOne({ where: { id } });
    if (!kullanici) throw new NotFoundException('Kullanıcı bulunamadı');
    return kullaniciGorunumu(kullanici);
  }
}
