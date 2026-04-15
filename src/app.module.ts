// ============================================================
// app.module.ts — El módulo raíz (la "pantalla de inicio" del juego)
// ============================================================
// Este es el punto de entrada de toda la aplicación NestJS.
// Configura:
// - Las variables de entorno (ConfigModule)
// - Las tareas programadas (ScheduleModule)
// - El módulo orquestador (SchedulerModule) que conecta todo

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { SchedulerModule } from './scheduler/scheduler.module';

@Module({
  imports: [
    // Carga las variables del archivo .env y las hace disponibles globalmente
    // Es como cargar la "configuración del juego" al inicio
    ConfigModule.forRoot({
      isGlobal: true,       // Disponible en todos los módulos sin importar de nuevo
      envFilePath: '.env',  // Archivo donde están las variables
    }),

    // Habilita el sistema de tareas programadas (cron jobs)
    // Es como activar el "reloj del mundo" en un juego
    ScheduleModule.forRoot(),

    // El módulo que orquesta todo el flujo
    SchedulerModule,
  ],
})
export class AppModule {}
