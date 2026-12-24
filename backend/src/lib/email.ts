import { env } from '../env';
import { log } from './logger';

const MAILJET_ENDPOINT = 'https://api.mailjet.com/v3.1/send';

export async function sendEmail(to: string, subject: string, text: string) {
  if (!env.MAILJET_API_KEY || !env.MAILJET_SECRET_KEY || !env.MAILJET_FROM_EMAIL) {
    if (env.NODE_ENV === 'production') {
      throw new Error('Mailjet is not configured');
    }
    log.info(`EMAIL to ${to}: ${subject}\n${text}`);
    return;
  }

  const response = await fetch(MAILJET_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${env.MAILJET_API_KEY}:${env.MAILJET_SECRET_KEY}`)}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      Messages: [
        {
          From: { Email: env.MAILJET_FROM_EMAIL, Name: env.MAILJET_FROM_NAME },
          To: [{ Email: to }],
          Subject: subject,
          TextPart: text,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Mailjet send failed: ${response.status} ${await response.text()}`);
  }
}