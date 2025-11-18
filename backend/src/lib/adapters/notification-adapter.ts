/**
 * Notification adapter interface for sending route updates
 */

import logger from '../logger';

export interface NotificationMessage {
  to: string; // email, phone, or webhook URL
  subject?: string;
  body: string;
  metadata?: Record<string, unknown>;
}

export interface INotificationAdapter {
  send(message: NotificationMessage): Promise<void>;
}

/**
 * Stub notification adapter (logs only)
 */
export class StubNotificationAdapter implements INotificationAdapter {
  async send(message: NotificationMessage): Promise<void> {
    logger.info({ message }, 'Notification sent (stub)');
  }
}

/**
 * Console notification adapter (for development)
 */
export class ConsoleNotificationAdapter implements INotificationAdapter {
  async send(message: NotificationMessage): Promise<void> {
    console.log('========== NOTIFICATION ==========');
    console.log(`To: ${message.to}`);
    if (message.subject) console.log(`Subject: ${message.subject}`);
    console.log(`Body: ${message.body}`);
    console.log('==================================');
  }
}

/**
 * Webhook notification adapter
 */
export class WebhookNotificationAdapter implements INotificationAdapter {
  constructor(private readonly webhookUrl: string) {}

  async send(message: NotificationMessage): Promise<void> {
    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message),
      });

      if (!response.ok) {
        throw new Error(`Webhook failed: ${response.statusText}`);
      }

      logger.info({ to: message.to, url: this.webhookUrl }, 'Notification sent via webhook');
    } catch (error) {
      logger.error({ error, message }, 'Failed to send webhook notification');
      throw error;
    }
  }
}

// Notification adapter registry
class NotificationAdapterRegistry {
  private adapter: INotificationAdapter = new StubNotificationAdapter();

  setAdapter(adapter: INotificationAdapter): void {
    this.adapter = adapter;
  }

  getAdapter(): INotificationAdapter {
    return this.adapter;
  }
}

export const notificationRegistry = new NotificationAdapterRegistry();
