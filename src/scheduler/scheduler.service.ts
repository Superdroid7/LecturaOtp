import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '../email/email.service';
import { OtpService } from '../otp/otp.service';
import { TeamsService } from '../teams/teams.service';

@Injectable()
export class SchedulerService implements OnModuleInit {
  private readonly logger = new Logger(SchedulerService.name);
  private readonly pollIntervalMs: number;
  private intervalRef: ReturnType<typeof setInterval> | null = null;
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

  onModuleInit(): void {
    this.logger.log(
      `🚀 Scheduler iniciado — revisando correo cada ${this.pollIntervalMs / 1000} segundos`,
    );

    void this.processEmails();

    this.intervalRef = setInterval(() => {
      void this.processEmails();
    }, this.pollIntervalMs);
  }

  private async processEmails(): Promise<void> {
    if (this.isProcessing) {
      this.logger.warn('⏳ Proceso anterior aún en curso, saltando este ciclo');
      return;
    }

    this.isProcessing = true;
    const startTime = Date.now();

    try {
      this.logger.log('─'.repeat(50));
      this.logger.log('🔄 Iniciando ciclo de revisión de correo...');

      const emails = await this.emailService.fetchUnreadEmails();

      if (emails.length === 0) {
        this.logger.log('💤 Sin correos nuevos. Esperando al siguiente ciclo...');
        return;
      }

      const otpResults = this.otpService.extractOtpFromEmails(emails);

      if (otpResults.length === 0) {
        this.logger.log(
          '🔍 Correos encontrados pero ninguno contenía un OTP válido',
        );
        return;
      }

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
