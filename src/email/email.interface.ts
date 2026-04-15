export interface ParsedEmail {
  from: string;
  subject: string;
  body: string;
  date: Date;
  messageId: string;
}
