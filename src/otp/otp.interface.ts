export interface OtpResult {
  code: string;
  source: string;
  subject: string;
  extractedAt: Date;
  emailDate: Date;
  isValid: boolean;
  minutesRemaining: number;
}
