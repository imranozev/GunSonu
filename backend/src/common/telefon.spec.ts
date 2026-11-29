import { telefonuNormallestir } from './telefon';

describe('telefonuNormallestir', () => {
  it.each([
    ['+90 532 123 45 67', '+905321234567'],
    ['905321234567', '+905321234567'],
    ['0532 123 45 67', '+905321234567'],
    ['532-123-4567', '+905321234567'],
    ['(0532) 123 45 67', '+905321234567'],
  ])('%s → %s', (ham, beklenen) => {
    expect(telefonuNormallestir(ham)).toBe(beklenen);
  });

  it.each(['0212 123 45 67', '12345', '', '+1 555 123 4567', undefined])('%s reddedilir', (ham) => {
    expect(() => telefonuNormallestir(ham)).toThrow('Geçerli bir cep telefonu');
  });
});
