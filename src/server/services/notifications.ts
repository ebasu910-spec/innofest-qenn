import crypto from 'node:crypto';
import {BRAND_CONFIG} from '../../lib/brand.config.ts';
import {db} from '../db.ts';

export interface NotificationProvider {
  sendSms(phone: string, message: string, userId?: string): Promise<void>;
  sendEmail(email: string, subject: string, body: string, userId?: string): Promise<void>;
}

class ConsoleDbNotificationProvider implements NotificationProvider {
  async sendSms(phone: string, message: string, userId?: string): Promise<void> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const brandedMessage = `[${BRAND_CONFIG.shortName}] ${message}`;
    db.prepare(
      'INSERT INTO notifications (id, user_id, channel, recipient, subject, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, userId ?? null, 'SMS', phone, 'SMS', brandedMessage, now);
    console.info(`[NotificationService:SMS] -> ${phone}: ${brandedMessage}`);
  }

  async sendEmail(email: string, subject: string, body: string, userId?: string): Promise<void> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const brandedSubject = subject.includes(BRAND_CONFIG.name) ? subject : `${subject} — ${BRAND_CONFIG.name}`;
    db.prepare(
      'INSERT INTO notifications (id, user_id, channel, recipient, subject, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, userId ?? null, 'EMAIL', email, brandedSubject, body, now);
    console.info(`[NotificationService:EMAIL] -> ${email} | ${brandedSubject}: ${body}`);
  }
}

export const notificationService: NotificationProvider = new ConsoleDbNotificationProvider();
