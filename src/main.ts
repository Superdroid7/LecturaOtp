import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Main');

  const app = await NestFactory.createApplicationContext(AppModule);

  logger.log('═'.repeat(55));
  logger.log('   🔐 LECTOR AUTOMÁTICO DE OTP — ACTIVO');
  logger.log('   📧 Monitoreando correo electrónico...');
  logger.log('   📤 Enviando a Microsoft Teams...');
  logger.log('═'.repeat(55));

  const shutdown = async (): Promise<void> => {
    logger.log('🛑 Apagando aplicación...');
    await app.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap();
