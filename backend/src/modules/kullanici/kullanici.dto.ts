import { ApiProperty } from '@nestjs/swagger';
import { DogrulamaDurumu, KullaniciRol } from '../../common/enums';

export class KullaniciYaniti {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ example: 'Ayşe Yılmaz', description: 'İlk girişte boş' }) ad_soyad: string;
  @ApiProperty({ example: '+905321234567' }) telefon: string;
  @ApiProperty({ enum: KullaniciRol, example: KullaniciRol.ALICI }) rol: KullaniciRol;
  @ApiProperty({
    enum: DogrulamaDurumu,
    description: 'Kurum onayı; "onayli" olmadan rezervasyon yapılamaz',
  })
  dogrulama_durumu: DogrulamaDurumu;
  @ApiProperty({ example: 0, description: 'Gelinmeyen rezervasyon sayısı (3 → 7 gün askı)' })
  ihlal_sayisi: number;
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  askiya_alinma_bitis: Date | null;
}
