import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DogrulamaDurumu, KullaniciRol } from '../../common/enums';

export class YonetimOzeti {
  @ApiProperty({ description: 'Başvurusu kurum onayı bekleyen alıcı' }) bekleyen_kullanici: number;
  @ApiProperty({ description: 'Onay bekleyen işletme başvurusu' }) bekleyen_isletme: number;
  @ApiProperty({ description: 'Yayında: kaldırılmamış, teslim süresi bitmemiş (stoğu biten dahil)' })
  aktif_ilan: number;
  @ApiProperty({ description: 'İstanbul saatine göre bugün' }) bugunku_rezervasyon: number;
  @ApiProperty({ description: 'Teslim edilen toplam ürün adedi' }) kurtarilan_urun: number;
  @ApiProperty({ description: 'İncelenmemiş şikâyet' }) acik_sikayet: number;
}

export class KullaniciYonetimIstegi {
  @ApiPropertyOptional({ enum: DogrulamaDurumu, description: 'Kurum onayı' })
  dogrulama_durumu?: DogrulamaDurumu;
  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Askı bitişi (gelecekte); null askıyı kaldırır ve ihlal sayacını sıfırlar',
  })
  askiya_alinma_bitis?: string | null;
  @ApiPropertyOptional({ enum: KullaniciRol, description: 'Yönetici kendi rolünü değiştiremez' })
  rol?: KullaniciRol;
}

export class IsletmeOnayIstegi {
  @ApiProperty({ example: true }) onayli_mi: boolean;
}

export class IlanKaldirmaYaniti {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ description: 'İhlal yazılmadan iptal edilen bekleyen rezervasyonlar' })
  iptal_edilen_rezervasyon: number;
}
