// İlk yöneticiyi atamak için: npm run yonetici-yap -- 0555 000 00 99
// Numara kayıtlı değilse hesap açılır. Sonra /yonetim adresinden SMS koduyla girilir.
import dataSource from './data-source';
import { telefonuNormallestir } from '../common/telefon';

async function calistir() {
  let telefon: string;
  try {
    telefon = telefonuNormallestir(process.argv[2]);
  } catch {
    console.error('Kullanım: npm run yonetici-yap -- 0555 000 00 99');
    process.exit(1);
  }
  await dataSource.initialize();
  await dataSource.query(
    `INSERT INTO kullanici (telefon, ad_soyad, rol, dogrulama_durumu)
     VALUES ($1, '', 'yonetici', 'onayli')
     ON CONFLICT (telefon) DO UPDATE SET rol = 'yonetici', dogrulama_durumu = 'onayli'`,
    [telefon],
  );
  await dataSource.destroy();
  console.log(`${telefon} artık yönetici. /yonetim adresinden SMS koduyla giriş yapabilir.`);
}
calistir();
