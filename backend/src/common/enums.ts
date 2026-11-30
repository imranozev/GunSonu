export enum KullaniciRol {
  ALICI = 'alici',
  ISLETME = 'isletme',
  YONETICI = 'yonetici',
}

export enum DogrulamaDurumu {
  BEKLEMEDE = 'beklemede',
  ONAYLI = 'onayli',
  REDDEDILDI = 'reddedildi',
}

export enum IsletmeTuru {
  FIRIN = 'firin',
  MARKET = 'market',
  PASTANE = 'pastane',
  MANAV = 'manav',
}

// Yalnızca kabul edilen kategoriler (bkz. sunum, Gıda Güvenliği).
// Çiğ et, kremalı tatlı, pişmiş yemek vb. bilinçli olarak yok.
export enum IlanKategori {
  UNLU_MAMUL = 'unlu_mamul',
  KURU_PASTA = 'kuru_pasta',
  PAKETLI = 'paketli',
  MEYVE_SEBZE = 'meyve_sebze',
  SUT_URUNU = 'sut_urunu',
}

export enum RezervasyonDurumu {
  BEKLIYOR = 'bekliyor',
  TESLIM = 'teslim',
  IPTAL = 'iptal', // kullanıcı vazgeçti
  SURESI_DOLDU = 'suresi_doldu', // 60 dk içinde gelinmedi → ihlal sayılır
}

// İhtiyaç sahibini yönlendiren kurum (mobil: lib/data/kimlik_api.dart → kurumlar).
// Onayı bu kurum verir; uygulama kimlik ya da gelir belgesi istemez (KVKK: asgari veri).
export enum BasvuruKurumu {
  GIDA_BANKASI = 'gida_bankasi',
  BELEDIYE = 'belediye',
  SYDV = 'sydv',
  MUHTARLIK = 'muhtarlik',
}
