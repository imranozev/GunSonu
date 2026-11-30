import { DogrulamaDurumu, KullaniciRol } from '../../common/enums';
import { basvuruEngeli, basvuruyuDenetle } from './basvuru.kurallari';

const gecerli = { ad_soyad: 'Ayşe  Yılmaz', kurum: 'gida_bankasi', ilce: 'Bağcılar' };
const hatalar = (ek: Record<string, unknown>) => {
  const sonuc = basvuruyuDenetle({ ...gecerli, ...ek });
  return sonuc.gecerli ? [] : sonuc.hatalar;
};

describe('basvuruyuDenetle', () => {
  it('geçerli başvuruyu temizleyerek kabul eder', () => {
    expect(basvuruyuDenetle({ ...gecerli, referans_no: ' GB-2026/114 ' })).toEqual({
      gecerli: true,
      basvuru: { ad_soyad: 'Ayşe Yılmaz', kurum: 'gida_bankasi', ilce: 'Bağcılar', referans_no: 'GB-2026/114' },
    });
  });

  it('referans no isteğe bağlıdır', () => {
    const sonuc = basvuruyuDenetle({ ...gecerli, referans_no: '' });
    expect(sonuc.gecerli && sonuc.basvuru.referans_no).toBeNull();
  });

  it.each(['sydv', 'belediye', 'muhtarlik'])('%s kurumu kabul edilir', (kurum) => {
    expect(hatalar({ kurum })).toEqual([]);
  });

  it('bilinmeyen kurumu reddeder', () => {
    expect(hatalar({ kurum: 'banka' })[0]).toMatch('kurum şunlardan biri');
  });

  it.each([[''], ['A'], ['Ayşe123']])('geçersiz ad soyad: "%s"', (ad_soyad) => {
    expect(hatalar({ ad_soyad })[0]).toMatch('Ad soyad');
  });

  it('ilçe zorunludur', () => {
    expect(hatalar({ ilce: ' ' })[0]).toMatch('İlçe');
  });

  it('belge ya da kimlik gibi fazladan alanı kabul etmez (asgari veri)', () => {
    expect(hatalar({ tc_kimlik_no: '11111111111' })[0]).toMatch('Bilinmeyen alan: tc_kimlik_no');
  });

  it('birden çok hatayı birlikte döner', () => {
    expect(basvuruyuDenetle({})).toMatchObject({ gecerli: false });
    expect(hatalar({ ad_soyad: '', kurum: 'x', ilce: '' })).toHaveLength(3);
  });
});

describe('basvuruEngeli', () => {
  const alici = { rol: KullaniciRol.ALICI, dogrulama_durumu: DogrulamaDurumu.BEKLEMEDE, basvuru_zamani: null };

  it('başvurusu olmayan alıcı başvurabilir', () => {
    expect(basvuruEngeli(alici)).toBeNull();
  });

  it('reddedilen alıcı yeniden başvurabilir', () => {
    expect(basvuruEngeli({ ...alici, dogrulama_durumu: DogrulamaDurumu.REDDEDILDI, basvuru_zamani: new Date() })).toBeNull();
  });

  it('inceleme sürerken ikinci başvuru olmaz', () => {
    expect(basvuruEngeli({ ...alici, basvuru_zamani: new Date() })).toBe('Başvurunuz inceleniyor');
  });

  it('onaylı hesap başvuramaz', () => {
    expect(basvuruEngeli({ ...alici, dogrulama_durumu: DogrulamaDurumu.ONAYLI })).toMatch('zaten');
  });

  it.each([KullaniciRol.ISLETME, KullaniciRol.YONETICI])('%s başvuramaz', (rol) => {
    expect(basvuruEngeli({ ...alici, rol })).toMatch('Yalnızca alıcı');
  });
});
