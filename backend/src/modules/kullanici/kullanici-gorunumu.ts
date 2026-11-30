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
  basvuru_zamani: k.basvuru_zamani,
  bildirim_acik: k.bildirim_acik,
});

/** Yönetim panelinde onay kararı için başvuru ayrıntısı da gösterilir. */
export const kullaniciYonetimGorunumu = (k: Kullanici) => ({
  ...kullaniciGorunumu(k),
  basvuru_kurumu: k.basvuru_kurumu,
  basvuru_ilce: k.basvuru_ilce,
  basvuru_referans_no: k.basvuru_referans_no,
  olusturulma_zamani: k.olusturulma_zamani,
});
