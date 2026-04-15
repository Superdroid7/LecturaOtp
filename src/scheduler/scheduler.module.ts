// ============================================================
// scheduler.module.ts — Módulo orquestador que conecta todo
// ============================================================
// Este módulo es como el "mapa del mundo" en un RPG:
// importa todos los gremios (módulos) y los pone a trabajar juntos.

import { Module } from '@nestjs/common';
import { EmailModule } from '../email/email.module';
import { OtpModule } from '../otp/otp.module';
import { TeamsModule } from '../teams/teams.module';
import { SchedulerService } from './scheduler.service';

@Module({
  imports: [EmailModule, OtpModule, TeamsModule], // Importa los 3 módulos
  providers: [SchedulerService],                   // Registra el orquestador
})
export class SchedulerModule {}
