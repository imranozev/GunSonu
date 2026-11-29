import { Isletme } from './isletme.entity';

/** konum (GeoJSON [boylam, enlem]) yerine açık enlem/boylam alanları. */
export const isletmeGorunumu = (i: Isletme) => ({
  id: i.id,
  ad: i.ad,
  tur: i.tur,
  adres: i.adres,
  enlem: i.konum.coordinates[1],
  boylam: i.konum.coordinates[0],
  kapanis_saati: i.kapanis_saati,
  onayli_mi: i.onayli_mi,
  olusturulma_zamani: i.olusturulma_zamani,
});
