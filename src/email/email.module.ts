// ============================================================
// email.module.ts — Registra el servicio de Email en NestJS
// ============================================================
// Un módulo en NestJS es como un "gremio" en un RPG:
// agrupa a los miembros (servicios) relacionados y los hace
// disponibles para que otros gremios (módulos) los usen.

import { Module } from '@nestjs/common';
import { EmailService } from './email.service';

@Module({
  providers: [EmailService],   // Registra el servicio dentro de este módulo
  exports: [EmailService],     // Lo hace visible para otros módulos que lo importen
})
export class EmailModule {}
