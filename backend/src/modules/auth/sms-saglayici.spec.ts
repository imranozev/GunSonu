import { NetgsmSmsSaglayici } from './sms-saglayici';

const yanit = (metin: string, durum = 200) => ({ ok: durum < 300, status: durum, text: async () => metin }) as Response;

describe('NetgsmSmsSaglayici', () => {
  const ayar = { kullanici: '8501234567', sifre: 'gizli', baslik: 'GUNSONU' };

  it('Netgsm\'e doğru parametrelerle gönderir', async () => {
    const istek = jest.fn().mockResolvedValue(yanit('00 123456789'));
    await new NetgsmSmsSaglayici(ayar, istek).gonder('+905321234567', 'Kodunuz: 123456');
    const [url, secenek] = istek.mock.calls[0];
    expect(url).toBe('https://api.netgsm.com.tr/sms/send/get');
    const govde = new URLSearchParams(secenek.body);
    expect(Object.fromEntries(govde)).toEqual({
      usercode: '8501234567', password: 'gizli', gsmno: '905321234567',
      message: 'Kodunuz: 123456', msgheader: 'GUNSONU', dil: 'TR',
    });
  });

  it.each(['30', '40', '70'])('Netgsm hata kodu %s → hata fırlatır', async (kod) => {
    const istek = jest.fn().mockResolvedValue(yanit(kod));
    await expect(new NetgsmSmsSaglayici(ayar, istek).gonder('+905321234567', 'x')).rejects.toThrow(`gönderilemedi: ${kod}`);
  });
});
