// ============================================================
// email.interface.ts — Define la "forma" de un correo procesado
// ============================================================
// Piensa en esto como la ficha de un item en un inventario:
// cada correo que leemos tiene estos datos esenciales.

/**
 * Representa un correo electrónico ya procesado y listo para analizar.
 * Es como un "item" en el inventario: tiene nombre, descripción y fecha.
 */
export interface ParsedEmail {
  /** Quién envió el correo (ej: "noreply@servicio.com") */
  from: string;

  /** Asunto del correo (ej: "Tu código de verificación") */
  subject: string;

  /** Contenido del correo en texto plano (sin HTML) */
  body: string;

  /** Fecha y hora en que se recibió el correo */
  date: Date;

  /** Identificador único del mensaje en el servidor de correo */
  messageId: string;
}
