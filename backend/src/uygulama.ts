import { INestApplication } from '@nestjs/common';

/** main.ts ve e2e testleri aynı ayarlarla çalışsın diye ortak yapılandırma. */
export function uygulamayiYapilandir(app: INestApplication) {
  app.setGlobalPrefix('api');
  // Flutter web (flutter run -d chrome) farklı porttan istek atar
  app.enableCors();
  return app;
}
