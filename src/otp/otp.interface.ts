// ============================================================
// otp.interface.ts — Define la "forma" de un resultado OTP
// ============================================================
// Como la ficha de un power-up: tiene el código, de dónde vino,
// cuándo se encontró, y si todavía está activo.

/**
 * Representa un código OTP extraído de un correo electrónico.
 * Contiene toda la información necesaria para mostrarlo en Teams.
 */
export interface OtpResult {
  /** El código OTP extraído (ej: "482917") */
  code: string;

  /** De quién vino el correo original (ej: "noreply@platzi.com") */
  source: string;

  /** Asunto del correo donde se encontró */
  subject: string;

  /** Fecha/hora en que se extrajo el código */
  extractedAt: Date;

  /** Fecha/hora del correo original */
  emailDate: Date;

  /** Si el OTP aún está dentro del tiempo de vigencia */
  isValid: boolean;

  /** Minutos restantes antes de que expire (0 si ya expiró) */
  minutesRemaining: number;
}
