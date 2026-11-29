import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import type { Request } from 'express';
import { Repository } from 'typeorm';
import { KullaniciRol } from '../../common/enums';
import {
  gelistirmeBasligiAcik,
  HERKESE_ACIK,
  OturumKullanicisi,
  ROLLER,
} from '../../common/yetki';
import { Kullanici } from '../kullanici/kullanici.entity';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type KimlikliIstek = Request & { kullanici?: OturumKullanicisi };

/**
 * Tüm uç noktalarda çalışır (APP_GUARD). @HerkeseAcik() olmayan her istek için
 * Bearer JWT doğrular, kullanıcıyı veritabanından yükler (silinmiş/rolü değişmiş
 * hesaplar eski token'la devam edemez) ve @Roller(...) varsa rolü denetler.
 */
@Injectable()
export class KimlikGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    @InjectRepository(Kullanici) private readonly kullanicilar: Repository<Kullanici>,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const hedefler = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(HERKESE_ACIK, hedefler)) return true;

    const istek = ctx.switchToHttp().getRequest<KimlikliIstek>();
    const id = await this.kimlikBul(istek);
    const kullanici = await this.kullanicilar.findOne({
      where: { id },
      select: { id: true, rol: true },
    });
    if (!kullanici) throw new UnauthorizedException('Oturum geçersiz, tekrar giriş yapın');
    istek.kullanici = { id: kullanici.id, rol: kullanici.rol };

    const roller = this.reflector.getAllAndOverride<KullaniciRol[]>(ROLLER, hedefler);
    if (roller?.length && !roller.includes(kullanici.rol)) {
      throw new ForbiddenException('Bu işlem için yetkiniz yok');
    }
    return true;
  }

  private async kimlikBul(istek: Request): Promise<string> {
    const [tur, token] = (istek.header('authorization') ?? '').split(' ');
    if (tur === 'Bearer' && token) {
      try {
        const { sub } = await this.jwt.verifyAsync<{ sub: string }>(token);
        return sub;
      } catch {
        throw new UnauthorizedException('Oturum süresi doldu, tekrar giriş yapın');
      }
    }
    const baslik = istek.header('x-kullanici-id');
    if (baslik && UUID.test(baslik) && gelistirmeBasligiAcik()) return baslik;
    throw new UnauthorizedException('Giriş yapmanız gerekiyor');
  }
}
