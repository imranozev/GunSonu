import { ApiProperty } from '@nestjs/swagger';
import { IlanKategori } from '../../common/enums';

class GeoJsonNokta {
  @ApiProperty({ example: 'Point' }) type: 'Point';
  @ApiProperty({ example: [28.859, 41.0412], description: '[boylam, enlem]', type: [Number] })
  coordinates: [number, number];
}

export class YakinIlanYaniti {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ example: 'Günlük Ekmek' }) urun_adi: string;
  @ApiProperty({ enum: IlanKategori }) kategori: IlanKategori;
  @ApiProperty({ example: 12 }) kalan_adet: number;
  @ApiProperty({ example: 3 }) kisi_basi_limit: number;
  @ApiProperty({ example: '2026-11-29', format: 'date' }) son_tuketim_tarihi: string;
  @ApiProperty({ format: 'date-time', description: 'UTC; mobilde yerel saate çevrilir' })
  teslim_baslangic: Date;
  @ApiProperty({ format: 'date-time' }) teslim_bitis: Date;
  @ApiProperty({ format: 'uuid' }) isletme_id: string;
  @ApiProperty({ example: 'Yener Fırını' }) isletme_adi: string;
  @ApiProperty({ example: 'Bağcılar' }) adres: string;
  @ApiProperty({ type: String, nullable: true, example: '/yuklemeler/....jpg', description: 'Sunucu adresine göre; yoksa null' })
  foto_url: string | null;
  @ApiProperty({ type: GeoJsonNokta }) konum: GeoJsonNokta;
  @ApiProperty({ example: 312, description: 'Kullanıcıya uzaklık (metre)' }) mesafe: number;
}

export class IlanOlusturIstegi {
  @ApiProperty({ example: 'Günlük ekmek' }) urun_adi: string;
  @ApiProperty({ enum: IlanKategori }) kategori: IlanKategori;
  @ApiProperty({ example: 12, minimum: 1, maximum: 500 }) toplam_adet: number;
  @ApiProperty({ example: 3, minimum: 1 }) kisi_basi_limit: number;
  @ApiProperty({
    example: '2026-11-29',
    format: 'date',
    description: 'İstanbul tarihi. Geçmiş olamaz; paketli: bugün/yarın, süt ürünü: bugün',
  })
  son_tuketim_tarihi: string;
  @ApiProperty({ format: 'date-time' }) teslim_baslangic: string;
  @ApiProperty({
    format: 'date-time',
    description:
      'En az 15 dk, en fazla 12 saat sonra (süt ürünü 2 saat); son tüketim gününü aşamaz',
  })
  teslim_bitis: string;
  @ApiProperty({ example: true, description: '"Ürün tüketime uygundur" beyanı; true olmalı' })
  uygunluk_beyani: boolean;
}

export class IlanYaniti {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ type: String, nullable: true, example: '/yuklemeler/....jpg', description: 'Sunucu adresine göre; yoksa null' })
  foto_url: string | null;
  @ApiProperty() urun_adi: string;
  @ApiProperty({ enum: IlanKategori }) kategori: IlanKategori;
  @ApiProperty() toplam_adet: number;
  @ApiProperty() kalan_adet: number;
  @ApiProperty({ format: 'date' }) son_tuketim_tarihi: string;
  @ApiProperty({ format: 'date-time' }) teslim_baslangic: Date;
  @ApiProperty({ format: 'date-time' }) teslim_bitis: Date;
}

export class IsletmeIlani {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() urun_adi: string;
  @ApiProperty({ enum: IlanKategori }) kategori: IlanKategori;
  @ApiProperty() toplam_adet: number;
  @ApiProperty() kalan_adet: number;
  @ApiProperty({ format: 'date' }) son_tuketim_tarihi: string;
  @ApiProperty({ format: 'date-time' }) teslim_baslangic: Date;
  @ApiProperty({ format: 'date-time' }) teslim_bitis: Date;
  @ApiProperty() isletme_adi: string;
  @ApiProperty({ type: String, nullable: true, example: '/yuklemeler/....jpg', description: 'Sunucu adresine göre; yoksa null' })
  foto_url: string | null;
  @ApiProperty({ enum: ['yayinda', 'tukendi', 'bitti', 'kaldirildi'] }) durum: string;
  @ApiProperty({ description: 'Ayırtılmış, henüz teslim alınmamış adet' }) bekleyen_adet: number;
  @ApiProperty() teslim_edilen_adet: number;
}

export class IsletmeIlanlariYaniti {
  @ApiProperty() toplam: number;
  @ApiProperty() sayfa: number;
  @ApiProperty() adet: number;
  @ApiProperty({ type: [IsletmeIlani] }) kayitlar: IsletmeIlani[];
}
