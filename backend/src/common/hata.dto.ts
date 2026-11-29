import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Tüm hatalarda dönen gövde. Mobil `message` alanını kullanıcıya gösterir. */
export class HataYaniti {
  @ApiProperty({ example: 400 }) statusCode: number;
  @ApiProperty({ example: 'Kod 6 haneli olmalı' }) message: string;
  @ApiPropertyOptional({ example: 'Bad Request' }) error?: string;
  @ApiPropertyOptional({
    description: 'Yalnızca kural motoru: ihlal edilen kuralların listesi',
    example: ['Tarihi geçmiş ürün eklenemez'],
    type: [String],
  })
  hatalar?: string[];
}
