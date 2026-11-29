// npm run openapi → docs/api/openapi.json (Elif ve hoca sunucuyu çalıştırmadan görebilsin).
// Veritabanı bağlantısı gerektirir (.env).
import { NestFactory } from '@nestjs/core';
import { mkdirSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { AppModule } from './app.module';
import { openApiBelgesi } from './uygulama';

async function uret() {
  const app = await NestFactory.create(AppModule, { logger: ['error'] });
  app.setGlobalPrefix('api');
  const hedef = join(__dirname, '..', '..', 'docs', 'api', 'openapi.json');
  mkdirSync(dirname(hedef), { recursive: true });
  writeFileSync(hedef, JSON.stringify(openApiBelgesi(app), null, 2) + '\n');
  await app.close();
  console.log(`OpenAPI yazıldı: ${hedef}`);
}
uret();
