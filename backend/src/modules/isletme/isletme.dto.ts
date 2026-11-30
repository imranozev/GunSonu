import { ApiProperty } from '@nestjs/swagger';
import { IsletmeTuru } from '../../common/enums';

export class IsletmeBasvuruIstegi {
  @ApiProperty({ example: 'Yener Fırını' }) ad: string;
  @ApiProperty({ enum: IsletmeTuru }) tur: IsletmeTuru;
  @ApiProperty({ example: 'Bağcılar, 1004. Sokak No: 3' }) adres: string;
  @ApiProperty({ example: 41.0412, description: 'Türkiye sınırları içinde' }) enlem: number;
  @ApiProperty({ example: 28.859 }) boylam: number;
  @ApiProperty({ example: '21:00', description: 'SS:DD' }) kapanis_saati: string;
}

export class IsletmeYaniti {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() ad: string;
  @ApiProperty({ enum: IsletmeTuru }) tur: IsletmeTuru;
  @ApiProperty() adres: string;
  @ApiProperty({ example: 41.0412 }) enlem: number;
  @ApiProperty({ example: 28.859 }) boylam: number;
  @ApiProperty({ example: '21:00:00' }) kapanis_saati: string;
  @ApiProperty({ description: 'Yönetici onaylayınca true; onaylanınca sahibinin rolü "isletme" olur' })
  onayli_mi: boolean;
  @ApiProperty({ format: 'date-time' }) olusturulma_zamani: Date;
}

export class AylikRapor {
  @ApiProperty({ example: '2026-11', description: 'İstanbul saatine göre ay' }) ay: string;
  @ApiProperty({ description: 'Bu ay verilen ilan' }) ilan_sayisi: number;
  @ApiProperty({ description: 'İlanlarda paylaşılan toplam ürün' }) paylasilan_urun: number;
  @ApiProperty({ description: 'İhtiyaç sahibine teslim edilen (bağışlanan) ürün' }) teslim_edilen_urun: number;
  @ApiProperty({ description: 'Ayırtılıp gelinmeyen ürün' }) gelinmeyen_urun: number;
  @ApiProperty({ description: 'Kimse ayırtmadan süresi biten ürün (israf riski)' }) kalan_urun: number;
  @ApiProperty({ example: 62.5, description: 'Teslim edilen / paylaşılan, yüzde' }) kurtarma_orani: number;
  @ApiProperty({ type: Number, nullable: true, example: 4.6, description: 'Şikâyet dışı değerlendirmelerin ortalaması; yoksa null' })
  ortalama_puan: number | null;
  @ApiProperty({ example: 0 }) sikayet_sayisi: number;
}
