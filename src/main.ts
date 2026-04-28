import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
// ✅ Import ES standard pour satisfaire ESLint
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');

  // ✅ On force le type en "any" ou en fonction pour contourner
  // l'erreur de signature d'appel sur les types CJS mal définis en ESM.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  app.use((cookieParser as any)());

  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
  });

  const port = process.env.PORT ?? 3002;
  await app.listen(port);
  console.log(`🚀 SUSTPA API démarrée sur http://localhost:${port}/api/v1`);
}

void bootstrap();
