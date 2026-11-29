import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { static as statikDosyalar } from 'express';
import { join } from 'path';

/** main.ts, e2e testleri ve openapi.json üretimi aynı ayarlarla çalışsın diye ortak yapılandırma. */
export function uygulamayiYapilandir(app: INestApplication) {
  app.setGlobalPrefix('api');
  // Flutter web (flutter run -d chrome) farklı porttan istek atar
  app.enableCors();
  // Sözleşme: /api/docs (arayüz), /api/docs-json (OpenAPI JSON)
  SwaggerModule.setup('api/docs', app, openApiBelgesi(app), {
    customSiteTitle: 'GünSonu API',
  });
  // Yönetim paneli (derleme gerektirmeyen statik sayfa); API'yi aynı adresten çağırır
  app.use('/yonetim', statikDosyalar(join(__dirname, '..', 'yonetim-paneli')));
  return app;
}

export function openApiBelgesi(app: INestApplication): OpenAPIObject {
  const ayarlar = new DocumentBuilder()
    .setTitle('GünSonu API')
    .setDescription(
      'Gün sonu ürünlerini ihtiyaç sahiplerine ulaştıran platformun sunucu API\'si.\n\n' +
        'Giriş: `POST /api/auth/sms` → SMS kodu → `POST /api/auth/sms/dogrula` → token. ' +
        'Korunan isteklerde `Authorization: Bearer <token>`. Hatalarda gövde `{ message }`. ' +
        'Tüm zamanlar UTC (ISO 8601), tarihler İstanbul\'a göre `YYYY-AA-GG`.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  return SwaggerModule.createDocument(app, ayarlar);
}
