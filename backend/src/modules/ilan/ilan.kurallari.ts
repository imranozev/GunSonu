import { IlanKategori } from '../../common/enums';
import { REZERVASYON_KURALLARI } from '../rezervasyon/rezervasyon.kurallari';
import { istanbulSaati, istanbulTarihi } from '../../common/zaman';

// Kural motoru: işletmenin yeni ilanı yayınlanmadan önce gıda güvenliği
// kurallarına göre denetlenir (bkz. sunum, Gıda Güvenliği). Saf fonksiyon;
// veritabanına dokunmaz, böylece kurallar tek başına test edilebilir.

const SAAT_MS = 3_600_000;
const EN_FAZLA_ADET = 500;
const TESLIM_PENCERESI_SAAT = 12; // gün sonu ilanı: en geç 12 saat içinde teslim
const SOGUK_ZINCIR_SAAT = 2; // süt ürünleri en geç 2 saat içinde teslim

export interface YeniIlan {
  urun_adi: string;
  kategori: IlanKategori;
  toplam_adet: number;
  kisi_basi_limit: number;
  son_tuketim_tarihi: string; // YYYY-MM-DD
  teslim_baslangic: Date;
  teslim_bitis: Date;
}

export type DenetimSonucu =
  | { gecerli: true; ilan: YeniIlan }
  | { gecerli: false; hatalar: string[] };


/**
 * @param kapanisSaati İşletmenin kapanış saati (SS:DD[:ss]). Verilirse teslim bu saatten
 * sonra bitemez; böylece ilan işletme kapanınca kendiliğinden yayından kalkar.
 */
// 06:00'dan önce kapanan işletme gece yarısından sonra kapanıyor demektir (ör. 02:00):
// akşam teslimleri serbest, yalnızca kapanış ile 06:00 arası yasak. Diğerlerinde
// kapanıştan sonrası ve gece yarısından sonrası (06:00'a kadar) yasak.
const SABAH = '06:00';
function kapanistanSonraMi(bitis: string, kapanis: string): boolean {
  return kapanis < SABAH ? bitis > kapanis && bitis < SABAH : bitis > kapanis || bitis < SABAH;
}

export function ilanKurallariniDenetle(
  govde: Record<string, unknown>,
  simdi = new Date(),
  kapanisSaati?: string,
): DenetimSonucu {
  const hatalar: string[] = [];

  const urunAdi = typeof govde.urun_adi === 'string' ? govde.urun_adi.trim() : '';
  if (urunAdi.length < 2 || urunAdi.length > 120) {
    hatalar.push('Ürün adı 2-120 karakter olmalı');
  }

  const kategori = govde.kategori as IlanKategori;
  if (!Object.values(IlanKategori).includes(kategori)) {
    hatalar.push(
      'Bu kategori kabul edilmiyor (çiğ et, kremalı tatlı, pişmiş yemek vb. paylaşılamaz)',
    );
  }

  const toplam = Number(govde.toplam_adet);
  const limit = Number(govde.kisi_basi_limit);
  if (!Number.isInteger(toplam) || toplam < 1 || toplam > EN_FAZLA_ADET) {
    hatalar.push(`Adet 1-${EN_FAZLA_ADET} arasında olmalı`);
  }
  if (!Number.isInteger(limit) || limit < 1 || (Number.isInteger(toplam) && limit > toplam)) {
    hatalar.push('Kişi başı limit en az 1 olmalı ve toplam adedi geçmemeli');
  }

  const bugun = istanbulTarihi(simdi);
  const yarin = istanbulTarihi(new Date(simdi.getTime() + 24 * SAAT_MS));
  const sonTarih = String(govde.son_tuketim_tarihi ?? '');
  const sonTarihGecerli =
    /^\d{4}-\d{2}-\d{2}$/.test(sonTarih) && !Number.isNaN(Date.parse(sonTarih));
  if (!sonTarihGecerli) {
    hatalar.push('Son tüketim tarihi zorunlu (YYYY-AA-GG)');
  } else if (sonTarih < bugun) {
    hatalar.push('Tarihi geçmiş ürün eklenemez');
  } else if (kategori === IlanKategori.PAKETLI && sonTarih > yarin) {
    hatalar.push('Paketli ürünlerde son tüketim tarihi bugün ya da yarın olmalı');
  } else if (kategori === IlanKategori.SUT_URUNU && sonTarih !== bugun) {
    hatalar.push('Süt ürünlerinde son tüketim tarihi bugün olmalı');
  }

  const baslangic = new Date(String(govde.teslim_baslangic ?? ''));
  const bitis = new Date(String(govde.teslim_bitis ?? ''));
  if (Number.isNaN(baslangic.getTime()) || Number.isNaN(bitis.getTime())) {
    hatalar.push('Teslim aralığı zorunlu');
  } else {
    if (baslangic >= bitis) hatalar.push('Teslim başlangıcı bitişten önce olmalı');
    const enAzDk = REZERVASYON_KURALLARI.enAzTeslimSuresiDk;
    if (bitis.getTime() - simdi.getTime() < enAzDk * 60_000) {
      hatalar.push(`Teslim bitişine en az ${enAzDk} dakika olmalı`);
    }
    // Ürün, son tüketim günü bittikten sonra teslim edilemez
    if (sonTarihGecerli && istanbulTarihi(bitis) > sonTarih) {
      hatalar.push('Teslim saati son tüketim tarihinden sonraya uzanamaz');
    }
    if (kapanisSaati && kapanistanSonraMi(istanbulSaati(bitis), kapanisSaati.slice(0, 5))) {
      hatalar.push(`Teslim, işletmenin kapanış saatinden (${kapanisSaati.slice(0, 5)}) sonra bitemez`);
    }
    const kalanSaat = (bitis.getTime() - simdi.getTime()) / SAAT_MS;
    if (kalanSaat > TESLIM_PENCERESI_SAAT) {
      hatalar.push(`Teslim en geç ${TESLIM_PENCERESI_SAAT} saat içinde bitmeli`);
    } else if (kategori === IlanKategori.SUT_URUNU && kalanSaat > SOGUK_ZINCIR_SAAT) {
      hatalar.push(`Soğuk zincir: süt ürünleri en geç ${SOGUK_ZINCIR_SAAT} saat içinde teslim edilmeli`);
    }
  }

  if (govde.uygunluk_beyani !== true) {
    hatalar.push('"Ürün tüketime uygundur" beyanı zorunlu');
  }

  if (hatalar.length > 0) return { gecerli: false, hatalar };
  return {
    gecerli: true,
    ilan: {
      urun_adi: urunAdi,
      kategori,
      toplam_adet: toplam,
      kisi_basi_limit: limit,
      son_tuketim_tarihi: sonTarih,
      teslim_baslangic: baslangic,
      teslim_bitis: bitis,
    },
  };
}
