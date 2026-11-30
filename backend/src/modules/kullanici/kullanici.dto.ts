import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BasvuruKurumu, DogrulamaDurumu, KullaniciRol, RezervasyonDurumu } from '../../common/enums';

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
  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'İhtiyaç sahibi başvurusu zamanı; beklemede + dolu = inceleniyor',
  })
  basvuru_zamani: Date | null;
  @ApiProperty({ description: 'Yakındaki yeni ilan bildirimi açık mı' })
  bildirim_acik: boolean;
}

export class BasvuruIstegi {
  @ApiProperty({ example: 'Ayşe Yılmaz', description: '2–120 karakter, yalnızca harf' })
  ad_soyad: string;
  @ApiProperty({ enum: BasvuruKurumu, description: 'Başvuranı yönlendiren kurum' })
  kurum: BasvuruKurumu;
  @ApiProperty({ example: 'Bağcılar' })
  ilce: string;
  @ApiPropertyOptional({ example: 'GB-2026/114', description: 'Kurumun verdiği referans (isteğe bağlı)' })
  referans_no?: string;
}

export class KullaniciGuncelleIstegi {
  @ApiProperty({ example: 'Ayşe Yılmaz', description: '2–120 karakter, yalnızca harf' })
  ad_soyad: string;
}

export class RezervasyonGecmisKaydi {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ example: 2 }) adet: number;
  @ApiProperty({ enum: RezervasyonDurumu }) durum: RezervasyonDurumu;
  @ApiProperty({ format: 'date-time' }) olusma_zamani: Date;
  @ApiProperty({ format: 'date-time' }) son_gecerlilik: Date;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) teslim_zamani: Date | null;
  @ApiProperty({ type: String, nullable: true, description: 'Yalnızca bekleyen rezervasyonda dolu' })
  qr_kodu: string | null;
  @ApiProperty({ example: 'Günlük Ekmek' }) urun_adi: string;
  @ApiProperty({ example: 'Yener Fırını' }) isletme_adi: string;
  @ApiProperty({ example: 'Bağcılar' }) adres: string;
}

export class RezervasyonGecmisiYaniti {
  @ApiProperty({ example: 7, description: 'Filtreye uyan toplam kayıt' }) toplam: number;
  @ApiProperty({ example: 1 }) sayfa: number;
  @ApiProperty({ example: 20 }) adet: number;
  @ApiProperty({ type: [RezervasyonGecmisKaydi] }) kayitlar: RezervasyonGecmisKaydi[];
}

export class BildirimAyariIstegi {
  @ApiProperty({ example: true }) acik: boolean;
  @ApiPropertyOptional({ description: 'Firebase Cloud Messaging cihaz token\'ı (acik=true iken zorunlu)' })
  token?: string;
  @ApiPropertyOptional({ example: 41.039, description: 'acik=true iken zorunlu; ~1 km\'ye yuvarlanarak saklanır' })
  enlem?: number;
  @ApiPropertyOptional({ example: 28.857 })
  boylam?: number;
}
