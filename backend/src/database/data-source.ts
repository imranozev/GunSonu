// TypeORM CLI için (npm run migration:*). Uygulama bu dosyayı kullanmaz.
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { veritabaniAyarlari } from './veritabani-ayarlari';

export default new DataSource({ ...veritabaniAyarlari(), migrationsRun: false });
