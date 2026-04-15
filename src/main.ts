// ============================================================
// main.ts — Punto de entrada de la aplicación
// ============================================================
// Esto es lo primero que se ejecuta cuando arrancas la app.
// Es como presionar "Start Game" en la pantalla de inicio.

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Main');

  // Crear la aplicación NestJS
  const app = await NestFactory.createApplicationContext(AppModule);

  // Mensaje de bienvenida
  logger.log('═'.repeat(55));
  logger.log('   🔐 LECTOR AUTOMÁTICO DE OTP — ACTIVO');
  logger.log('   📧 Monitoreando correo electrónico...');
  logger.log('   📤 Enviando a Microsoft Teams...');
  logger.log('═'.repeat(55));

  // Manejar el cierre limpio de la aplicación
  const shutdown = async (): Promise<void> => {
    logger.log('🛑 Apagando aplicación...');
    await app.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);   // Ctrl+C
  process.on('SIGTERM', shutdown);  // Kill signal
}

bootstrap();
