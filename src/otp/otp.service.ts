// ============================================================
// otp.service.ts — El "Analista" que examina correos y extrae OTPs
// ============================================================
// Este servicio recibe un correo ya procesado, analiza su contenido
// y decide si contiene un OTP válido. Es como un analista en un RPG
// que examina los items encontrados y te dice cuáles son útiles.

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ParsedEmail } from '../email/email.interface';
import { OtpResult } from './otp.interface';

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  // Patrón regex para encontrar el OTP en el texto del correo
  private readonly otpRegex: RegExp;

  // Palabras clave que debe contener el asunto para ser un correo de OTP
  private readonly subjectFilter: RegExp;

  // Minutos de vigencia del OTP
  private readonly validityMinutes: number;

  constructor(private readonly configService: ConfigService) {
    // Leer configuración desde las variables de entorno
    const regexPattern = this.configService.get<string>(
      'OTP_REGEX',
      '\\b(\\d{4,8})\\b', // Default: números de 4 a 8 dígitos
    );
    this.otpRegex = new RegExp(regexPattern, 'g');

    const filterPattern = this.configService.get<string>(
      'OTP_SUBJECT_FILTER',
      'OTP|código|verification|code|verify|contraseña|password|token',
    );
    this.subjectFilter = new RegExp(filterPattern, 'i'); // 'i' = no importa mayúsculas/minúsculas

    this.validityMinutes = this.configService.get<number>(
      'OTP_VALIDITY_MINUTES',
      5, // Default: 5 minutos (estándar de la industria)
    );

    this.logger.log(
      `🔧 Configurado: regex=${regexPattern}, vigencia=${this.validityMinutes}min`,
    );
  }

  /**
   * Procesa un array de correos y extrae los OTPs válidos.
   *
   * Flujo:
   * 1. Filtra solo los correos cuyo asunto contenga palabras clave de OTP
   * 2. Busca el patrón del OTP en el cuerpo del correo
   * 3. Valida que el OTP no haya expirado por tiempo
   * 4. Retorna los resultados válidos
   */
  extractOtpFromEmails(emails: ParsedEmail[]): OtpResult[] {
    const results: OtpResult[] = [];

    for (const email of emails) {
      // Paso 1: ¿El asunto menciona algo relacionado con OTP?
      if (!this.isRelevantEmail(email)) {
        this.logger.log(`⏭️ Correo ignorado (no relevante): "${email.subject}"`);
        continue;
      }

      // Paso 2: Buscar el código OTP en el cuerpo del correo
      const otpCode = this.findOtpInText(email.body);

      if (!otpCode) {
        this.logger.warn(
          `⚠️ Correo relevante pero sin OTP encontrado: "${email.subject}"`,
        );
        continue;
      }

      // Paso 3: Verificar si el OTP aún está vigente
      const now = new Date();
      const { isValid, minutesRemaining } = this.checkValidity(email.date, now);

      // Paso 4: Crear el resultado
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

  /**
   * Verifica si un correo es relevante (su asunto contiene palabras clave de OTP).
   * Es como el filtro de un inventario: solo muestra las pociones, no las espadas.
   */
  private isRelevantEmail(email: ParsedEmail): boolean {
    return this.subjectFilter.test(email.subject);
  }

  /**
   * Busca un código OTP dentro del texto del correo.
   * Usa la expresión regular configurada para encontrar el patrón.
   *
   * Si hay varios números que coinciden, toma el ÚLTIMO encontrado,
   * ya que en correos reenviados el OTP real suele estar más abajo.
   */
  private findOtpInText(text: string): string | null {
    // Resetear el regex para nueva búsqueda
    this.otpRegex.lastIndex = 0;

    const matches: string[] = [];
    let match: RegExpExecArray | null;

    // Buscar todas las coincidencias
    while ((match = this.otpRegex.exec(text)) !== null) {
      matches.push(match[1]);
    }

    if (matches.length === 0) {
      return null;
    }

    // Tomar el último match (en correos reenviados, el OTP suele estar al final)
    return matches[matches.length - 1];
  }

  /**
   * Verifica si un OTP aún está dentro del tiempo de vigencia.
   *
   * Compara la fecha del correo con la hora actual.
   * Si han pasado más minutos de los configurados, el OTP expiró.
   */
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
