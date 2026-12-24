import nodemailer from 'nodemailer';
import { env } from '../env';
import { log } from './logger';

const transport = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null;

export async function sendEmail(to: string, subject: string, text: string) {
  if (!transport) return log.info(`EMAIL to ${to}: ${subject}\n${text}`);
  await transport.sendMail({ from: env.EMAIL_FROM, to, subject, text });
}
