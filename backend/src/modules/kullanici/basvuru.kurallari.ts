import { BasvuruKurumu, DogrulamaDurumu, KullaniciRol } from '../../common/enums';

// İhtiyaç sahibi başvurusu kuralları. Saf fonksiyonlar; veritabanına dokunmaz,
// böylece tek başına test edilebilir (bkz. basvuru.kurallari.spec.ts).
// KVKK "yalnızca gerekli veri": kimlik ya da gelir belgesi istenmez; doğrulamayı
// başvuranı yönlendiren kurum kendi kaydından yapar, yönetici panelden onaylar.

export interface Basvuru {
  ad_soyad: string;
  kurum: BasvuruKurumu;
  ilce: string;
  referans_no: string | null;
}

export type BasvuruDenetimi =
  | { gecerli: true; basvuru: Basvuru }
  | { gecerli: false; hatalar: string[] };

const IZINLI_ALANLAR = ['ad_soyad', 'kurum', 'ilce', 'referans_no'];
const HARF = /^[\p{L} .'-]+$/u;

const temizle = (deger: unknown) =>
  typeof deger === 'string' ? deger.trim().replace(/\s+/g, ' ') : '';

export function basvuruyuDenetle(govde: Record<string, unknown>): BasvuruDenetimi {
  const hatalar: string[] = [];

  const izinsiz = Object.keys(govde).filter((a) => !IZINLI_ALANLAR.includes(a));
  if (izinsiz.length) hatalar.push(`Bilinmeyen alan: ${izinsiz.join(', ')}`);

  const adSoyad = temizle(govde.ad_soyad);
  if (adSoyad.length < 2 || adSoyad.length > 120 || !HARF.test(adSoyad)) {
    hatalar.push('Ad soyad 2-120 karakter olmalı ve yalnızca harf içermeli');
  }

  const kurum = govde.kurum as BasvuruKurumu;
  if (!Object.values(BasvuruKurumu).includes(kurum)) {
    hatalar.push(`kurum şunlardan biri olmalı: ${Object.values(BasvuruKurumu).join(', ')}`);
  }

  const ilce = temizle(govde.ilce);
  if (ilce.length < 2 || ilce.length > 60 || !HARF.test(ilce)) {
    hatalar.push('İlçe 2-60 karakter olmalı ve yalnızca harf içermeli');
  }

  let referansNo: string | null = null;
  if (govde.referans_no !== undefined && govde.referans_no !== null && govde.referans_no !== '') {
    referansNo = temizle(govde.referans_no);
    if (referansNo.length < 1 || referansNo.length > 40 || !/^[\p{L}\d ./-]+$/u.test(referansNo)) {
      hatalar.push('Referans no en fazla 40 karakter olmalı (harf, rakam, / . -)');
    }
  }

  if (hatalar.length) return { gecerli: false, hatalar };
  return { gecerli: true, basvuru: { ad_soyad: adSoyad, kurum, ilce, referans_no: referansNo } };
}

export interface BasvuruSahibi {
  rol: KullaniciRol;
  dogrulama_durumu: DogrulamaDurumu;
  basvuru_zamani: Date | null;
}

/**
 * Başvuru yapılabilir mi? Yalnızca alıcı; onaylıysa gerek yok; inceleme sürerken
 * yeni başvuru yok; reddedilen yeniden başvurabilir. Mobildeki `basvurabilir` ile aynı.
 * Uygunsa null, değilse sebebi döner.
 */
export function basvuruEngeli(k: BasvuruSahibi): string | null {
  if (k.rol !== KullaniciRol.ALICI) return 'Yalnızca alıcı hesapları başvuru yapabilir';
  if (k.dogrulama_durumu === DogrulamaDurumu.ONAYLI) return 'Hesabınız zaten kurum onaylı';
  if (k.dogrulama_durumu === DogrulamaDurumu.BEKLEMEDE && k.basvuru_zamani) {
    return 'Başvurunuz inceleniyor';
  }
  return null;
}
