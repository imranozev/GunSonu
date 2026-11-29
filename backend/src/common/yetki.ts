import { SetMetadata } from '@nestjs/common';
import { KullaniciRol } from './enums';

export const HERKESE_ACIK = 'herkeseAcik';
export const ROLLER = 'roller';

/** Uç nokta giriş gerektirmez. Varsayılan: tüm uç noktalar korumalı. */
export const HerkeseAcik = () => SetMetadata(HERKESE_ACIK, true);

/** Yalnızca bu rollerdeki kullanıcılar erişebilir (alici, isletme, yonetici). */
export const Roller = (...roller: KullaniciRol[]) => SetMetadata(ROLLER, roller);

/** Kimlik denetimi isteğe bu bilgiyi ekler. */
export interface OturumKullanicisi {
  id: string;
  rol: KullaniciRol;
}

/**
 * Geliştirme süresince `x-kullanici-id` başlığı kabul edilir mi?
 * Mobil uygulama JWT'ye tamamen geçene kadar; üretimde her zaman kapalı.
 */
export const gelistirmeBasligiAcik = () =>
  process.env.GELISTIRME_KIMLIK_BASLIGI === 'true' && process.env.NODE_ENV !== 'production';
