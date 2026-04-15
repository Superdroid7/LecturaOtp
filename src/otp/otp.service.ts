import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ParsedEmail } from '../email/email.interface';
import { OtpResult } from './otp.interface';

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);
  private readonly otpRegex: RegExp;
  private readonly subjectFilter: RegExp;
  private readonly validityMinutes: number;

  constructor(private readonly configService: ConfigService) {
    const regexPattern = this.configService.get<string>(
      'OTP_REGEX',
      '\\b(\\d{4,8})\\b',
    );
    this.otpRegex = new RegExp(regexPattern, 'g');

    const filterPattern = this.configService.get<string>(
      'OTP_SUBJECT_FILTER',
      'OTP|código|verification|code|verify|contraseña|password|token',
    );
    this.subjectFilter = new RegExp(filterPattern, 'i');

    this.validityMinutes = this.configService.get<number>(
      'OTP_VALIDITY_MINUTES',
      5,
    );

    this.logger.log(
      `🔧 Configurado: regex=${regexPattern}, vigencia=${this.validityMinutes}min`,
    );
  }

  extractOtpFromEmails(emails: ParsedEmail[]): OtpResult[] {
    const results: OtpResult[] = [];

    for (const email of emails) {
      if (!this.isRelevantEmail(email)) {
        this.logger.log(`⏭️ Correo ignorado (no relevante): "${email.subject}"`);
        continue;
      }

      const otpCode = this.findOtpInText(email.body);

      if (!otpCode) {
        this.logger.warn(
          `⚠️ Correo relevante pero sin OTP encontrado: "${email.subject}"`,
        );
        continue;
      }

      const now = new Date();
      const { isValid, minutesRemaining } = this.checkValidity(email.date, now);

      const result: OtpResult = {
        code: otpCode,
        source: email.from,
        subject: email.subject,
        extractedAt: now,
        emailDate: email.date,
        isValid,
        minutesRemaining,
      };

      if (isValid) {
        this.logger.log(
          `🔑 OTP encontrado: ${otpCode} (${minutesRemaining.toFixed(1)} min restantes)`,
        );
      } else {
        this.logger.warn(
          `⏰ OTP encontrado pero EXPIRADO: ${otpCode} (correo de hace ${(-minutesRemaining).toFixed(1)} min)`,
        );
      }

      results.push(result);
    }

    return results;
  }

  private isRelevantEmail(email: ParsedEmail): boolean {
    return this.subjectFilter.test(email.subject);
  }

  private findOtpInText(text: string): string | null {
    this.otpRegex.lastIndex = 0;

    const matches: string[] = [];
    let match: RegExpExecArray | null;

    while ((match = this.otpRegex.exec(text)) !== null) {
      matches.push(match[1]);
    }

    if (matches.length === 0) {
      return null;
    }

    return matches[matches.length - 1];
  }

  private checkValidity(
    emailDate: Date,
    now: Date,
  ): { isValid: boolean; minutesRemaining: number } {
    const elapsedMs = now.getTime() - emailDate.getTime();
    const elapsedMinutes = elapsedMs / (1000 * 60);
    const minutesRemaining = this.validityMinutes - elapsedMinutes;

    return {
      isValid: minutesRemaining > 0,
      minutesRemaining: Math.max(0, minutesRemaining),
    };
  }
}
