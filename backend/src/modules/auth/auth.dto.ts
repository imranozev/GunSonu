import { ApiProperty } from '@nestjs/swagger';
import { KullaniciYaniti } from '../kullanici/kullanici.dto';

export class KodGonderIstegi {
  @ApiProperty({
    example: '0532 123 45 67',
    description: 'Türkiye cep numarası; +90, 90, 0 önekli ya da öneksiz yazılabilir',
  })
  telefon: string;
}

export class KodDogrulaIstegi extends KodGonderIstegi {
  @ApiProperty({ example: '123456', description: 'SMS ile gelen 6 haneli kod' })
  kod: string;
}

export class GirisYaniti {
  @ApiProperty({ description: 'JWT; sonraki isteklerde Authorization: Bearer <token>' })
  token: string;
  @ApiProperty({ type: KullaniciYaniti }) kullanici: KullaniciYaniti;
}
