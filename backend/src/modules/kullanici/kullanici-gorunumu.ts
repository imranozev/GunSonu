import { Kullanici } from './kullanici.entity';

/** API'de dönen kullanıcı (mobil: lib/models/kullanici.dart). */
export const kullaniciGorunumu = (k: Kullanici) => ({
  id: k.id,
  ad_soyad: k.ad_soyad,
  telefon: k.telefon,
  rol: k.rol,
  dogrulama_durumu: k.dogrulama_durumu,
  ihlal_sayisi: k.ihlal_sayisi,
  askiya_alinma_bitis: k.askiya_alinma_bitis,
});
