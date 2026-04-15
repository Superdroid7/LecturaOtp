import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { ParsedEmail } from './email.interface';

@Injectable()
export class EmailService implements OnModuleDestroy {
  private readonly logger = new Logger(EmailService.name);
  private client: ImapFlow | null = null;

  constructor(private readonly configService: ConfigService) {}

  private createClient(): ImapFlow {
    return new ImapFlow({
      host: this.configService.getOrThrow<string>('EMAIL_HOST'),
      port: this.configService.getOrThrow<number>('EMAIL_PORT'),
      secure: true,
      auth: {
        user: this.configService.getOrThrow<string>('EMAIL_USER'),
        pass: this.configService.getOrThrow<string>('EMAIL_PASSWORD'),
      },
      logger: false,
    });
  }

  async fetchUnreadEmails(): Promise<ParsedEmail[]> {
    const emails: ParsedEmail[] = [];

    try {
      this.client = this.createClient();
      await this.client.connect();
      this.logger.log('📧 Conectado al servidor de correo');

      const lock = await this.client.getMailboxLock('INBOX');

      try {
        const searchResults = await this.client.search({ seen: false });

        if (!searchResults || searchResults.length === 0) {
          this.logger.log('📭 No hay correos nuevos');
          return emails;
        }

        this.logger.log(`📬 Encontrados ${searchResults.length} correo(s) nuevo(s)`);

        for (const uid of searchResults) {
          try {
            const message = await this.client.fetchOne(uid, {
              source: true,
            });

            if (!message || !message.source) {
              this.logger.warn(`⚠️ No se pudo descargar el correo UID ${uid}`);
              continue;
            }

            const parsed = await simpleParser(message.source);

            const email: ParsedEmail = {
              from: parsed.from?.text ?? 'Desconocido',
              subject: parsed.subject ?? 'Sin asunto',
              body: parsed.text ?? '',
              date: parsed.date ?? new Date(),
              messageId: parsed.messageId ?? `unknown-${uid}`,
            };

            emails.push(email);

            await this.client.messageFlagsAdd(uid, ['\\Seen']);
            this.logger.log(`✅ Correo procesado: "${email.subject}"`);
          } catch (error) {
            this.logger.error(
              `❌ Error procesando correo UID ${uid}: ${(error as Error).message}`,
            );
          }
        }
      } finally {
        lock.release();
      }
    } catch (error) {
      this.logger.error(
        `❌ Error conectando al correo: ${(error as Error).message}`,
      );
    } finally {
      await this.disconnect();
    }

    return emails;
  }

  private async disconnect(): Promise<void> {
    if (this.client) {
      try {
        await this.client.logout();
      } catch {
        this.client.close();
      }
      this.client = null;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.disconnect();
    this.logger.log('🔌 Conexión al correo cerrada');
  }
}
