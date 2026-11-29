import { BadRequestException } from '@nestjs/common';

const EN_FAZLA = 50;

/** ?sayfa=1&adet=20 → { sayfa, adet, atla } (adet en fazla 50) */
export function sayfalama(sorgu: { sayfa?: string; adet?: string }) {
  const sayfa = Number(sorgu.sayfa ?? 1);
  const adet = Number(sorgu.adet ?? 20);
  if (!Number.isInteger(sayfa) || sayfa < 1) throw new BadRequestException('sayfa 1 veya büyük olmalı');
  if (!Number.isInteger(adet) || adet < 1 || adet > EN_FAZLA) {
    throw new BadRequestException(`adet 1-${EN_FAZLA} arasında olmalı`);
  }
  return { sayfa, adet, atla: (sayfa - 1) * adet };
}
