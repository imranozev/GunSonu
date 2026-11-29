import { join } from 'path';
import type { DataSourceOptions } from 'typeorm';

/**
 * Uygulama ve TypeORM CLI (migration) aynı ayarları kullanır.
 * Şema yalnızca migration dosyalarıyla değişir; synchronize kapalıdır.
 */
export const veritabaniAyarlari = (
  env: NodeJS.ProcessEnv = process.env,
): DataSourceOptions => ({
  type: 'postgres',
  host: env.DB_HOST ?? 'localhost',
  port: Number(env.DB_PORT ?? 5432),
  username: env.DB_USER ?? 'gunsonu',
  password: env.DB_PASSWORD ?? 'gunsonu',
  database: env.DB_NAME ?? 'gunsonu',
  entities: [join(__dirname, '..', '**', '*.entity.{js,ts}')],
  migrations: [join(__dirname, 'migrations', '*.{js,ts}')],
  synchronize: false,
  // Açılışta bekleyen migration'lar uygulanır; kapatmak için DB_MIGRATION_CALISTIR=false
  migrationsRun: env.DB_MIGRATION_CALISTIR !== 'false',
});
