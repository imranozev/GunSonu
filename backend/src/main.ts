import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  // Flutter web (flutter run -d chrome) farklı porttan istek atar
  app.enableCors();
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
