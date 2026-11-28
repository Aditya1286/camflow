import nodemailer from 'nodemailer';
import { env } from './env.js';

const hasSmtp = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD);

const transporter = hasSmtp
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASSWORD,
      },
    })
  : null;

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendMail(options: SendMailOptions): Promise<void> {
  if (!transporter) {
    if (env.NODE_ENV === 'development') {
      console.log(`[Mailer Dev Fallback] To: ${options.to} | Subject: ${options.subject}`);
    }
    return;
  }

  await transporter.sendMail({
    from: `"CampusFlow" <${env.SMTP_USER}>`,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  });
}
