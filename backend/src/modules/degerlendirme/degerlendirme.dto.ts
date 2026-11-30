import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DegerlendirmeIstegi {
  @ApiProperty({ example: 5, minimum: 1, maximum: 5 }) puan: number;
  @ApiPropertyOptional({ example: 'Ekmekler tazeydi, teşekkürler', description: 'En fazla 500 karakter' })
  yorum?: string;
  @ApiPropertyOptional({
    example: false,
    description: 'Şikâyet ise true; yorum zorunlu (en az 10 karakter). Süresi dolan rezervasyonda yalnızca şikâyet açılabilir.',
  })
  sikayet_mi?: boolean;
}

export class DegerlendirmeYaniti {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ format: 'uuid' }) rezervasyon_id: string;
  @ApiProperty() puan: number;
  @ApiProperty({ type: String, nullable: true }) yorum: string | null;
  @ApiProperty() sikayet_mi: boolean;
  @ApiProperty({ format: 'date-time' }) olusturulma_zamani: Date;
}
