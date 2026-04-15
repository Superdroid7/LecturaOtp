// ============================================================
// teams.module.ts — Registra el servicio de Teams en NestJS
// ============================================================

import { Module } from '@nestjs/common';
import { TeamsService } from './teams.service';

@Module({
  providers: [TeamsService],
  exports: [TeamsService],
})
export class TeamsModule {}
