import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { uygulamayiYapilandir } from './uygulama';

async function bootstrap() {
  const app = uygulamayiYapilandir(await NestFactory.create(AppModule));
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
