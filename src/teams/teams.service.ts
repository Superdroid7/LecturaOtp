import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { OtpResult } from '../otp/otp.interface';

@Injectable()
export class TeamsService {
  private readonly logger = new Logger(TeamsService.name);
  private readonly webhookUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.webhookUrl = this.configService.getOrThrow<string>('TEAMS_WEBHOOK_URL');
  }

  async sendOtpToTeams(otp: OtpResult): Promise<boolean> {
    try {
      const card = this.buildAdaptiveCard(otp);

      const response = await axios.post(this.webhookUrl, card, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 10000,
      });

      if (response.status >= 200 && response.status < 300) {
        this.logger.log(
          `📤 OTP enviado a Teams: ${otp.code} (${otp.isValid ? 'VIGENTE' : 'EXPIRADO'})`,
        );
        return true;
      }

      this.logger.warn(
        `⚠️ Teams respondió con status inesperado: ${response.status}`,
      );
      return false;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Error desconocido';
      this.logger.error(`❌ Error enviando a Teams: ${message}`);
      return false;
    }
  }

  private buildAdaptiveCard(otp: OtpResult): Record<string, unknown> {
    const statusEmoji = otp.isValid ? '🟢' : '🔴';
    const statusText = otp.isValid
      ? `VIGENTE (${otp.minutesRemaining.toFixed(1)} min restantes)`
      : 'EXPIRADO';

    return {
      type: 'message',
      attachments: [
        {
          contentType: 'application/vnd.microsoft.card.adaptive',
          contentUrl: null,
          content: {
            $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
            type: 'AdaptiveCard',
            version: '1.2',
            body: [
              {
                type: 'TextBlock',
                text: '🔐 Código OTP Detectado',
                weight: 'Bolder',
                size: 'Large',
                color: 'Accent',
              },
              {
                type: 'ColumnSet',
                columns: [
                  {
                    type: 'Column',
                    width: 'auto',
                    items: [
                      {
                        type: 'TextBlock',
                        text: 'CÓDIGO:',
                        weight: 'Bolder',
                        size: 'Medium',
                      },
                    ],
                  },
                  {
                    type: 'Column',
                    width: 'stretch',
                    items: [
                      {
                        type: 'TextBlock',
                        text: otp.code,
                        weight: 'Bolder',
                        size: 'ExtraLarge',
                        color: otp.isValid ? 'Good' : 'Attention',
                      },
                    ],
                  },
                ],
              },
              {
                type: 'FactSet',
                facts: [
                  {
                    title: 'Estado',
                    value: `${statusEmoji} ${statusText}`,
                  },
                  {
                    title: 'Origen',
                    value: otp.source,
                  },
                  {
                    title: 'Asunto',
                    value: otp.subject,
                  },
                  {
                    title: 'Fecha del correo',
                    value: otp.emailDate.toLocaleString('es-CO', {
                      timeZone: 'America/Bogota',
                    }),
                  },
                  {
                    title: 'Extraído a las',
                    value: otp.extractedAt.toLocaleString('es-CO', {
                      timeZone: 'America/Bogota',
                    }),
                  },
                ],
              },
            ],
          },
        },
      ],
    };
  }
}
