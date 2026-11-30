import { ilanKurallariniDenetle } from './ilan.kurallari';

// İstanbul 29 Kasım 2026 01:30 (UTC 28 Kasım 22:30): saat dilimi hatasının görüldüğü an
const SIMDI = new Date('2026-11-28T22:30:00Z');
const gecerli = {
  urun_adi: 'Günlük Ekmek',
  kategori: 'unlu_mamul',
  toplam_adet: 10,
  kisi_basi_limit: 2,
  son_tuketim_tarihi: '2026-11-29',
  teslim_baslangic: '2026-11-28T22:30:00Z',
  teslim_bitis: '2026-11-29T00:30:00Z', // 03:30 İstanbul
  uygunluk_beyani: true,
};
const hatalar = (ek: Record<string, unknown>) => {
  const sonuc = ilanKurallariniDenetle({ ...gecerli, ...ek }, SIMDI);
  return sonuc.gecerli ? [] : sonuc.hatalar;
};

describe('ilan kural motoru', () => {
  describe('kapanış saati', () => {
    // SIMDI İstanbul 01:30; teslim_bitis 03:30. Akşam senaryoları için ayrı an.
    const AKSAM = new Date('2026-11-29T15:00:00Z'); // İstanbul 18:00
    const aksamIlani = (bitisIst: string) => ({
      ...gecerli,
      teslim_baslangic: '2026-11-29T15:00:00Z',
      teslim_bitis: `2026-11-29T${bitisIst}:00+03:00`,
    });
    const kapanis = (bitisIst: string, saat: string) => {
      const s = ilanKurallariniDenetle(aksamIlani(bitisIst), AKSAM, saat);
      return s.gecerli ? [] : s.hatalar;
    };

    it('kapanıştan önce ya da tam kapanışta biten teslim kabul', () => {
      expect(kapanis('20:30', '21:00:00')).toEqual([]);
      expect(kapanis('21:00', '21:00:00')).toEqual([]);
    });
    it('kapanıştan sonra biten teslim reddedilir', () => {
      expect(kapanis('21:30', '21:00:00').join()).toContain('kapanış saatinden (21:00)');
    });
    it('gece yarısından sonra kapanan işletmede akşam teslimi serbest', () => {
      expect(kapanis('23:30', '02:00:00')).toEqual([]);
    });
    it('gece yarısından sonra kapanan işletmede kapanıştan sonrası yasak', () => {
      // SIMDI 01:30, teslim 03:30; işletme 02:00'de kapanıyor
      const s = ilanKurallariniDenetle(gecerli, SIMDI, '02:00');
      expect(s.gecerli ? '' : s.hatalar.join()).toContain('kapanış saatinden (02:00)');
    });
    it('normal saatte kapanan işletmede gece yarısından sonrası yasak', () => {
      const s = ilanKurallariniDenetle(gecerli, SIMDI, '21:00');
      expect(s.gecerli ? '' : s.hatalar.join()).toContain('kapanış saatinden (21:00)');
    });
  });


  it('geçerli ilanı kabul eder', () => {
    expect(hatalar({})).toEqual([]);
  });

  it.each([
    ['tarihi geçmiş ürün (İstanbul\'a göre dün)', { son_tuketim_tarihi: '2026-11-28' }, 'Tarihi geçmiş'],
    ['kabul edilmeyen kategori', { kategori: 'cig_et' }, 'kategori kabul edilmiyor'],
    ['beyan yok', { uygunluk_beyani: false }, 'beyanı zorunlu'],
    ['limit adedi aşıyor', { kisi_basi_limit: 20 }, 'Kişi başı limit'],
    ['paketli, tarih 3 gün sonra', { kategori: 'paketli', son_tuketim_tarihi: '2026-12-02' }, 'bugün ya da yarın'],
    ['süt ürünü, teslim 5 saat sonra', { kategori: 'sut_urunu', teslim_bitis: '2026-11-29T03:30:00Z' }, 'Soğuk zincir'],
    ['teslim 10 dk sonra bitiyor', { teslim_bitis: '2026-11-28T22:40:00Z' }, 'en az 15 dakika'],
    ['teslim son tüketim gününden sonraya uzanıyor', { teslim_bitis: '2026-11-29T21:30:00Z' }, 'son tüketim tarihinden sonraya'],
    ['teslim 12 saatten uzun', { son_tuketim_tarihi: '2026-11-30', teslim_bitis: '2026-11-29T12:00:00Z' }, '12 saat'],
  ])('%s reddedilir', (_ad, ek, mesaj) => {
    expect(hatalar(ek).join(' | ')).toContain(mesaj);
  });
});
