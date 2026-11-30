import { corsKokenleri } from './uygulama';

describe('corsKokenleri', () => {
  it('liste verilirse yalnızca o adresler (boşluklar temizlenir)', () => {
    expect(corsKokenleri({ CORS_KOKENLERI: 'https://a.com, http://localhost:8080 ,', NODE_ENV: 'production' })).toEqual([
      'https://a.com',
      'http://localhost:8080',
    ]);
  });
  it('liste yoksa geliştirmede hepsine izin verir', () => {
    expect(corsKokenleri({ NODE_ENV: 'development' })).toBe(true);
    expect(corsKokenleri({ CORS_KOKENLERI: '' })).toBe(true);
  });
  it('liste yoksa üretimde tarayıcıdan erişimi kapatır', () => {
    expect(corsKokenleri({ NODE_ENV: 'production' })).toBe(false);
  });
});
