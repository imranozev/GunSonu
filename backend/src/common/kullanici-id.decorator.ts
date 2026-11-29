import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { OturumKullanicisi } from './yetki';

/** Giriş yapmış kullanıcının kimliği (KimlikGuard tarafından doğrulanmış). */
export const KullaniciId = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): string => {
    const istek = ctx.switchToHttp().getRequest<Request & { kullanici?: OturumKullanicisi }>();
    if (!istek.kullanici) throw new UnauthorizedException('Giriş yapmanız gerekiyor');
    return istek.kullanici.id;
  },
);
