// ============================================================
// email.service.ts — El "Explorador" que va al correo a buscar mensajes
// ============================================================
// Este servicio se conecta al servidor de correo (Gmail) usando IMAP
// y trae todos los correos nuevos (no leídos). Es como un explorador
// que entra a una mazmorra (el inbox) y recoge los items (correos).

import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { ParsedEmail } from './email.interface';

@Injectable()
export class EmailService implements OnModuleDestroy {
  // El "diario de aventura" donde anotamos todo lo que pasa
  private readonly logger = new Logger(EmailService.name);

  // La conexión al servidor de correo (como la llave de la mazmorra)
  private client: ImapFlow | null = null;

  constructor(private readonly configService: ConfigService) {}

  /**
   * Crea y devuelve una conexión al servidor IMAP.
   * Es como preparar el equipo antes de entrar a la mazmorra:
   * necesitas la dirección (host), la puerta (port), y tus credenciales.
   */
  private createClient(): ImapFlow {
    return new ImapFlow({
      host: this.configService.getOrThrow<string>('EMAIL_HOST'),
      port: this.configService.getOrThrow<number>('EMAIL_PORT'),
      secure: true, // Siempre usar conexión cifrada (SSL/TLS)
      auth: {
        user: this.configService.getOrThrow<string>('EMAIL_USER'),
        pass: this.configService.getOrThrow<string>('EMAIL_PASSWORD'),
      },
      logger: false, // Desactivamos el log interno de ImapFlow para no llenar la consola
    });
  }

  /**
   * Lee todos los correos NO LEÍDOS del inbox.
   * 
   * Flujo:
   * 1. Conectarse al servidor de correo
   * 2. Abrir la bandeja de entrada (INBOX)
   * 3. Buscar mensajes no leídos (UNSEEN)
   * 4. Para cada uno: descargar, convertir a texto, y marcar como leído
   * 5. Cerrar la conexión
   * 
   * Retorna un array de correos procesados (ParsedEmail[])
   */
  async fetchUnreadEmails(): Promise<ParsedEmail[]> {
    const emails: ParsedEmail[] = [];

    try {
      // Paso 1: Crear una nueva conexión y conectar
      this.client = this.createClient();
      await this.client.connect();
      this.logger.log('📧 Conectado al servidor de correo');

      // Paso 2: Abrir el INBOX (bandeja de entrada)
      // El "false" significa que NO lo abrimos en modo solo lectura,
      // porque necesitamos marcar los correos como leídos
      const lock = await this.client.getMailboxLock('INBOX');

      try {
        // Paso 3: Buscar correos no leídos
        const searchResults = await this.client.search({ seen: false });

        // ImapFlow retorna false si la búsqueda falla, o un array vacío si no hay resultados
        if (!searchResults || searchResults.length === 0) {
          this.logger.log('📭 No hay correos nuevos');
          return emails;
        }

        this.logger.log(`📬 Encontrados ${searchResults.length} correo(s) nuevo(s)`);

        // Paso 4: Procesar cada correo encontrado
        for (const uid of searchResults) {
          try {
            // Descargar el contenido completo del correo
            const message = await this.client.fetchOne(uid, {
              source: true, // Queremos el contenido completo (raw)
            });

            // fetchOne puede retornar false si no encuentra el mensaje
            if (!message || !message.source) {
              this.logger.warn(`⚠️ No se pudo descargar el correo UID ${uid}`);
              continue;
            }

            // Convertir el contenido "crudo" a algo legible
            const parsed = await simpleParser(message.source);

            // Crear nuestro objeto limpio (ParsedEmail)
            const email: ParsedEmail = {
              from: parsed.from?.text ?? 'Desconocido',
              subject: parsed.subject ?? 'Sin asunto',
              body: parsed.text ?? '',
              date: parsed.date ?? new Date(),
              messageId: parsed.messageId ?? `unknown-${uid}`,
            };

            emails.push(email);

            // Paso 5: Marcar como leído para no procesarlo de nuevo
            await this.client.messageFlagsAdd(uid, ['\\Seen']);
            this.logger.log(`✅ Correo procesado: "${email.subject}"`);
          } catch (error) {
            this.logger.error(
              `❌ Error procesando correo UID ${uid}: ${(error as Error).message}`,
            );
          }
        }
      } finally {
        // Siempre liberar el lock del buzón, pase lo que pase
        lock.release();
      }
    } catch (error) {
      this.logger.error(
        `❌ Error conectando al correo: ${(error as Error).message}`,
      );
    } finally {
      // Siempre cerrar la conexión al terminar
      await this.disconnect();
    }

    return emails;
  }

  /**
   * Cierra la conexión al servidor de correo de forma segura.
   * Como guardar la partida y salir del juego sin corromper el save.
   */
  private async disconnect(): Promise<void> {
    if (this.client) {
      try {
        await this.client.logout();
      } catch {
        // Si falla el logout limpio, forzamos el cierre
        this.client.close();
      }
      this.client = null;
    }
  }

  /**
   * Se ejecuta cuando NestJS se apaga (ej: Ctrl+C).
   * Asegura que la conexión al correo se cierre correctamente.
   */
  async onModuleDestroy(): Promise<void> {
    await this.disconnect();
    this.logger.log('🔌 Conexión al correo cerrada');
  }
}
