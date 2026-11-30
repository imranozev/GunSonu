import { join } from 'path';

export const FOTOGRAF_SINIRI = 5 * 1024 * 1024; // 5 MB
export const FOTOGRAF_YOLU = '/yuklemeler';

/** Fotoğrafların saklandığı klasör (sunucu diski). Varsayılan: backend/yuklemeler */
export const yuklemeKlasoru = () => process.env.YUKLEME_KLASORU ?? join(__dirname, '..', '..', '..', 'yuklemeler');

/**
 * Dosya türü, istemcinin bildirdiği türe ya da uzantıya değil ilk baytlara bakılarak
 * belirlenir; resim olmayan dosya (ör. .png adlı bir betik) reddedilir.
 */
export function resimUzantisi(b: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}
