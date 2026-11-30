import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { KullaniciRol, RezervasyonDurumu } from '../../common/enums';
import { HataYaniti } from '../../common/hata.dto';
import { KullaniciId } from '../../common/kullanici-id.decorator';
import { Roller } from '../../common/yetki';
import { Rezervasyon } from '../rezervasyon/rezervasyon.entity';
import { DegerlendirmeIstegi, DegerlendirmeYaniti } from './degerlendirme.dto';
import { Degerlendirme } from './degerlendirme.entity';

const DEGERLENDIRME_SURESI_GUN = 7;

@ApiTags('Rezervasyonlar')
@ApiBearerAuth()
@Controller('rezervasyonlar')
export class DegerlendirmeController {
  constructor(
    @InjectRepository(Degerlendirme) private readonly degerlendirmeler: Repository<Degerlendirme>,
    @InjectRepository(Rezervasyon) private readonly rezervasyonlar: Repository<Rezervasyon>,
  ) {}

  // POST /api/rezervasyonlar/:id/degerlendirme { puan, yorum?, sikayet_mi? }
  @Post(':id/degerlendirme')
  @Roller(KullaniciRol.ALICI)
  @ApiOperation({
    summary: 'Teslimden sonra değerlendirme ya da şikâyet (rezervasyon başına bir kez, 7 gün içinde)',
    description:
      'Teslim edilen rezervasyon puanlanabilir. İşletme ürünü vermediği için süresi dolan rezervasyonda yalnızca şikâyet açılabilir. Şikâyetler yönetim panelinde incelenir; işletmeye alıcının adı gösterilmez.',
  })
  @ApiBody({ type: DegerlendirmeIstegi })
  @ApiCreatedResponse({ type: DegerlendirmeYaniti })
  @ApiResponse({ status: 400, type: HataYaniti })
  @ApiResponse({ status: 409, type: HataYaniti, description: 'Zaten değerlendirildi' })
  async degerlendir(
    @KullaniciId() kullaniciId: string,
    @Param('id', ParseUUIDPipe) rezervasyonId: string,
    @Body() govde: Record<string, unknown>,
  ) {
    const rezervasyon = await this.rezervasyonlar.findOne({ where: { id: rezervasyonId, kullanici_id: kullaniciId } });
    if (!rezervasyon) throw new NotFoundException('Rezervasyon bulunamadı');

    const puan = Number(govde?.puan);
    const sikayet = govde?.sikayet_mi === true;
    const yorum = typeof govde?.yorum === 'string' ? govde.yorum.trim() : '';
    if (!Number.isInteger(puan) || puan < 1 || puan > 5) throw new BadRequestException('Puan 1-5 arasında olmalı');
    if (yorum.length > 500) throw new BadRequestException('Yorum en fazla 500 karakter olmalı');
    if (sikayet && yorum.length < 10) throw new BadRequestException('Şikâyet için en az 10 karakterlik açıklama yazın');

    if (rezervasyon.durum === RezervasyonDurumu.SURESI_DOLDU) {
      if (!sikayet) throw new ForbiddenException('Teslim alınmayan rezervasyon yalnızca şikâyet edilebilir');
    } else if (rezervasyon.durum !== RezervasyonDurumu.TESLIM) {
      throw new ForbiddenException('Yalnızca teslim edilen rezervasyon değerlendirilebilir');
    }
    const gecenGun = (Date.now() - rezervasyon.olusma_zamani.getTime()) / 864e5;
    if (gecenGun > DEGERLENDIRME_SURESI_GUN) {
      throw new ForbiddenException(`Değerlendirme süresi (${DEGERLENDIRME_SURESI_GUN} gün) doldu`);
    }

    const sonuc = await this.degerlendirmeler
      .createQueryBuilder()
      .insert()
      .values({ rezervasyon_id: rezervasyonId, puan, yorum: yorum || null, sikayet_mi: sikayet })
      .orIgnore() // rezervasyon_id UNIQUE: eşzamanlı ikinci istek
      .returning(['id', 'rezervasyon_id', 'puan', 'yorum', 'sikayet_mi', 'olusturulma_zamani'])
      .execute();
    if (!sonuc.raw.length) throw new ConflictException('Bu rezervasyon zaten değerlendirildi');
    return sonuc.raw[0];
  }
}
