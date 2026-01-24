import type { Logger } from 'pino';
import { createHmac } from 'crypto';

export type WebhookEventType =
  | 'room.created'
  | 'room.deleted'
  | 'user.joined'
  | 'user.left'
  | 'document.updated'
  | 'connection.established'
  | 'connection.closed';

export interface WebhookEvent<T = unknown> {
  id: string;
  type: WebhookEventType;
  timestamp: string;
  data: T;
}

export interface RoomCreatedData {
  roomId: string;
}

export interface RoomDeletedData {
  roomId: string;
}

export interface UserJoinedData {
  roomId: string;
  userId: string;
  connectionId: string;
}

export interface UserLeftData {
  roomId: string;
  userId: string;
  connectionId: string;
}

export interface DocumentUpdatedData {
  roomId: string;
  updateSize: number;
}

export interface ConnectionData {
  connectionId: string;
  clientId: string;
  userId?: string;
}

export interface WebhookDispatcherOptions {
  url: string;
  secret?: string;
  logger?: Logger;
  retryAttempts?: number;
  retryDelay?: number;
}

export class WebhookDispatcher {
  private url: string;
  private secret?: string;
  private logger?: Logger;
  private retryAttempts: number;
  private retryDelay: number;
  private queue: WebhookEvent[] = [];
  private processing = false;

  constructor(options: WebhookDispatcherOptions) {
    this.url = options.url;
    this.secret = options.secret;
    this.logger = options.logger;
    this.retryAttempts = options.retryAttempts ?? 3;
    this.retryDelay = options.retryDelay ?? 1000;
  }

  async dispatch<T>(type: WebhookEventType, data: T): Promise<void> {
    const event: WebhookEvent<T> = {
      id: crypto.randomUUID(),
      type,
      timestamp: new Date().toISOString(),
      data,
    };

    this.queue.push(event);
    this.processQueue();
  }

  private async processQueue(): Promise<void> {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0) {
      const event = this.queue.shift()!;
      await this.sendEvent(event);
    }

    this.processing = false;
  }

  private async sendEvent(event: WebhookEvent): Promise<void> {
    const body = JSON.stringify(event);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Presence-Event': event.type,
      'X-Presence-Event-Id': event.id,
    };

    if (this.secret) {
      const signature = this.generateSignature(body);
      headers['X-Presence-Signature'] = signature;
    }

    for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
      try {
        const response = await fetch(this.url, {
          method: 'POST',
          headers,
          body,
        });

        if (response.ok) {
          this.logger?.debug({ eventId: event.id, type: event.type }, 'Webhook delivered');
          return;
        }

        if (response.status >= 400 && response.status < 500) {
          // Client error, don't retry
          this.logger?.warn(
            { eventId: event.id, status: response.status },
            'Webhook failed with client error'
          );
          return;
        }

        // Server error, retry
        this.logger?.warn(
          { eventId: event.id, status: response.status, attempt },
          'Webhook failed, retrying'
        );
      } catch (error) {
        this.logger?.warn({ eventId: event.id, error, attempt }, 'Webhook request failed');
      }

      if (attempt < this.retryAttempts) {
        await this.delay(this.retryDelay * attempt);
      }
    }

    this.logger?.error({ eventId: event.id }, 'Webhook delivery failed after all retries');
  }

  private generateSignature(body: string): string {
    const hmac = createHmac('sha256', this.secret!);
    hmac.update(body);
    return `sha256=${hmac.digest('hex')}`;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Helper methods for common events
  async roomCreated(roomId: string): Promise<void> {
    await this.dispatch<RoomCreatedData>('room.created', { roomId });
  }

  async roomDeleted(roomId: string): Promise<void> {
    await this.dispatch<RoomDeletedData>('room.deleted', { roomId });
  }

  async userJoined(roomId: string, userId: string, connectionId: string): Promise<void> {
    await this.dispatch<UserJoinedData>('user.joined', { roomId, userId, connectionId });
  }

  async userLeft(roomId: string, userId: string, connectionId: string): Promise<void> {
    await this.dispatch<UserLeftData>('user.left', { roomId, userId, connectionId });
  }

  async documentUpdated(roomId: string, updateSize: number): Promise<void> {
    await this.dispatch<DocumentUpdatedData>('document.updated', { roomId, updateSize });
  }

  async connectionEstablished(connectionId: string, clientId: string, userId?: string): Promise<void> {
    await this.dispatch<ConnectionData>('connection.established', { connectionId, clientId, userId });
  }

  async connectionClosed(connectionId: string, clientId: string, userId?: string): Promise<void> {
    await this.dispatch<ConnectionData>('connection.closed', { connectionId, clientId, userId });
  }
}

export function createWebhookDispatcher(options: WebhookDispatcherOptions): WebhookDispatcher {
  return new WebhookDispatcher(options);
}
