// Uygulamadaki tüm "bugün", "yarın" ve "günlük" hesapları İstanbul saatine göre
// yapılır. Sunucunun (TZ) ya da veritabanının (timezone) ayarına güvenilmez:
// Docker'daki Node ve PostgreSQL varsayılan olarak UTC'dir ve orada gün 03:00'te
// değişir; bu da süresi geçmiş ürünün kabul edilmesine yol açar.

export const SAAT_DILIMI = 'Europe/Istanbul';

/** Verilen anın İstanbul'daki tarihi: YYYY-MM-DD */
export const istanbulTarihi = (an: Date = new Date()): string =>
  an.toLocaleDateString('en-CA', { timeZone: SAAT_DILIMI });

/** Verilen anın İstanbul'daki saati: SS:DD (00–23) */
export const istanbulSaati = (an: Date): string =>
  an.toLocaleTimeString('en-GB', { timeZone: SAAT_DILIMI, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** SQL: İstanbul'a göre bugünün tarihi (date). */
export const SQL_BUGUN = `(now() AT TIME ZONE '${SAAT_DILIMI}')::date`;

/** SQL: İstanbul'da bugünün 00:00'ı (timestamptz). */
export const SQL_GUN_BASI = `(date_trunc('day', now() AT TIME ZONE '${SAAT_DILIMI}') AT TIME ZONE '${SAAT_DILIMI}')`;
