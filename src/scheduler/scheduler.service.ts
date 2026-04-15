// ============================================================
// scheduler.service.ts — El "Director de Orquesta" que conecta todo
// ============================================================
// Este servicio es el corazón de la aplicación. Cada X segundos,
// ejecuta el flujo completo: leer correos → extraer OTP → enviar a Teams.
//
// Es como el "game loop" de un videojuego: se repite constantemente,
// revisando si hay algo nuevo que procesar.

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '../email/email.service';
import { OtpService } from '../otp/otp.service';
import { TeamsService } from '../teams/teams.service';

@Injectable()
export class SchedulerService implements OnModuleInit {
  private readonly logger = new Logger(SchedulerService.name);

  // Intervalo entre cada revisión (en milisegundos)
  private readonly pollIntervalMs: number;

  // Referencia al timer para poder detenerlo al apagar
  private intervalRef: ReturnType<typeof setInterval> | null = null;

  // Bandera para evitar que dos revisiones se ejecuten simultáneamente
  private isProcessing = false;

  constructor(
    private readonly emailService: EmailService,
    private readonly otpService: OtpService,
    private readonly teamsService: TeamsService,
    private readonly configService: ConfigService,
  ) {
    const seconds = this.configService.get<number>('POLL_INTERVAL_SECONDS', 30);
    this.pollIntervalMs = seconds * 1000;
  }

  /**
   * Se ejecuta automáticamente cuando NestJS termina de iniciar.
   * Arranca el "game loop" que revisa el correo periódicamente.
   */
  onModuleInit(): void {
    this.logger.log(
      `🚀 Scheduler iniciado — revisando correo cada ${this.pollIntervalMs / 1000} segundos`,
    );

    // Ejecutar inmediatamente la primera vez
    void this.processEmails();

    // Luego repetir cada X segundos
    this.intervalRef = setInterval(() => {
      void this.processEmails();
    }, this.pollIntervalMs);
  }

  /**
   * Flujo principal: Leer correos → Extraer OTP → Enviar a Teams.
   *
   * Es como un turno en un juego por turnos:
   * 1. EXPLORAR: ir al correo y traer mensajes nuevos
   * 2. ANALIZAR: revisar cada mensaje buscando OTPs
   * 3. REPORTAR: enviar los OTPs encontrados a Teams
   */
  private async processEmails(): Promise<void> {
    // Evitar que se ejecuten dos procesos al mismo tiempo
    // (como un "mutex" o "turno bloqueado" en un juego)
    if (this.isProcessing) {
      this.logger.warn('⏳ Proceso anterior aún en curso, saltando este ciclo');
      return;
    }

    this.isProcessing = true;
    const startTime = Date.now();

    try {
      this.logger.log('─'.repeat(50));
      this.logger.log('🔄 Iniciando ciclo de revisión de correo...');

      // === PASO 1: EXPLORAR (leer correos nuevos) ===
      const emails = await this.emailService.fetchUnreadEmails();

      if (emails.length === 0) {
        this.logger.log('💤 Sin correos nuevos. Esperando al siguiente ciclo...');
        return;
      }

      // === PASO 2: ANALIZAR (extraer OTPs) ===
      const otpResults = this.otpService.extractOtpFromEmails(emails);

      if (otpResults.length === 0) {
        this.logger.log(
          '🔍 Correos encontrados pero ninguno contenía un OTP válido',
        );
        return;
      }

      // === PASO 3: REPORTAR (enviar a Teams) ===
      let sentCount = 0;
      for (const otp of otpResults) {
        const sent = await this.teamsService.sendOtpToTeams(otp);
        if (sent) sentCount++;
      }

      this.logger.log(
        `✅ Ciclo completado: ${otpResults.length} OTP(s) encontrado(s), ${sentCount} enviado(s) a Teams`,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Error desconocido';
      this.logger.error(`💥 Error en el ciclo de procesamiento: ${message}`);
    } finally {
      const elapsed = Date.now() - startTime;
      this.logger.log(`⏱️ Ciclo tomó ${elapsed}ms`);
      this.isProcessing = false;
    }
  }
}
