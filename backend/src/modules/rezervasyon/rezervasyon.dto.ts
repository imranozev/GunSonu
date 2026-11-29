import { ApiProperty } from '@nestjs/swagger';
import { RezervasyonDurumu } from '../../common/enums';

export class RezervasyonOlusturIstegi {
  @ApiProperty({ format: 'uuid' }) ilan_id: string;
  @ApiProperty({ example: 2, minimum: 1, description: 'İlanın kişi başı limitini aşamaz' })
  adet: number;
}

export class RezervasyonYaniti {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ format: 'uuid' }) ilan_id: string;
  @ApiProperty({ example: 2 }) adet: number;
  @ApiProperty({ example: 'Ex1f_q1_Clo7zfk1unC9hQ', description: 'QR koda dönüştürülecek değer' })
  qr_kodu: string;
  @ApiProperty({ enum: RezervasyonDurumu }) durum: RezervasyonDurumu;
  @ApiProperty({ format: 'date-time', description: 'Bu saate kadar teslim alınmalı (en fazla 60 dk)' })
  son_gecerlilik: Date;
}

export class RezervasyonOzeti {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() adet: number;
  @ApiProperty() qr_kodu: string;
  @ApiProperty({ enum: RezervasyonDurumu }) durum: RezervasyonDurumu;
  @ApiProperty({ format: 'date-time' }) son_gecerlilik: Date;
  @ApiProperty({ example: 'Günlük Ekmek' }) urun_adi: string;
  @ApiProperty({ example: 'Yener Fırını' }) isletme_adi: string;
  @ApiProperty({ example: 'Bağcılar' }) adres: string;
}

export class TeslimIstegi {
  @ApiProperty({ description: 'Alıcının gösterdiği QR koddaki değer' }) qr_kodu: string;
}

export class TeslimYaniti {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() adet: number;
  @ApiProperty({ example: 'Günlük Ekmek' }) urun_adi: string;
}
