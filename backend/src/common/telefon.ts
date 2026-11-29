import { BadRequestException } from '@nestjs/common';

/**
 * Türkiye cep numarasını +905XXXXXXXXX biçimine çevirir.
 * Kabul edilenler: +90 532 123 45 67, 905321234567, 0532 123 45 67, 532-123-4567
 */
export function telefonuNormallestir(ham: unknown): string {
  const rakamlar = typeof ham === 'string' ? ham.replace(/[\s\-()]/g, '') : '';
  const eslesme = /^(?:\+?90|0)?(5\d{9})$/.exec(rakamlar);
  if (!eslesme) {
    throw new BadRequestException('Geçerli bir cep telefonu numarası girin (ör. 0532 123 45 67)');
  }
  return `+90${eslesme[1]}`;
}
