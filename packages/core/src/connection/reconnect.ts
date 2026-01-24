import { ConnectionState } from '@presence/shared';

import { createConnectionError } from '../errors';
import type { ReconnectState } from '../types/connection';
import { EventEmitter } from '../utils/event-emitter';

interface ReconnectEvents {
  reconnecting: [attempt: number, delay: number];
  reconnected: [];
  failed: [error: Error];
  [key: string]: unknown[];
}

export interface ReconnectOptions {
  /**
   * Initial delay between reconnection attempts in ms
   */
  initialDelay: number;

  /**
   * Maximum delay between reconnection attempts in ms
   */
  maxDelay: number;

  /**
   * Maximum number of reconnection attempts
   */
  maxAttempts: number;

  /**
   * Factor for exponential backoff (default: 2)
   */
  backoffFactor?: number;

  /**
   * Add random jitter to delay (0-1, default: 0.1)
   */
  jitter?: number;
}

const DEFAULT_OPTIONS: ReconnectOptions = {
  initialDelay: 1000,
  maxDelay: 30000,
  maxAttempts: 10,
  backoffFactor: 2,
  jitter: 0.1,
};

export class ReconnectManager extends EventEmitter<ReconnectEvents> {
  private options: ReconnectOptions;
  private state: ReconnectState;
  private connectFn: () => Promise<void>;
  private getConnectionState: () => ConnectionState;

  constructor(
    options: Partial<ReconnectOptions>,
    connectFn: () => Promise<void>,
    getConnectionState: () => ConnectionState
  ) {
    super();
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.connectFn = connectFn;
    this.getConnectionState = getConnectionState;
    this.state = this.createInitialState();
  }

  private createInitialState(): ReconnectState {
    return {
      attempt: 0,
      delay: this.options.initialDelay,
      isReconnecting: false,
      timerId: undefined,
    };
  }

  /**
   * Calculate the next delay with exponential backoff and jitter
   */
  private calculateDelay(attempt: number): number {
    const { initialDelay, maxDelay, backoffFactor = 2, jitter = 0.1 } = this.options;

    // Exponential backoff
    let delay = initialDelay * Math.pow(backoffFactor, attempt);

    // Apply max cap
    delay = Math.min(delay, maxDelay);

    // Add jitter (random variation)
    if (jitter > 0) {
      const jitterAmount = delay * jitter;
      delay += Math.random() * jitterAmount * 2 - jitterAmount;
    }

    return Math.round(delay);
  }

  /**
   * Start reconnection process
   */
  startReconnecting(): void {
    if (this.state.isReconnecting) {
      return;
    }

    this.state.isReconnecting = true;
    this.state.attempt = 0;
    this.scheduleReconnect();
  }

  /**
   * Schedule the next reconnection attempt
   */
  private scheduleReconnect(): void {
    if (!this.state.isReconnecting) {
      return;
    }

    if (this.state.attempt >= this.options.maxAttempts) {
      this.handleMaxAttemptsReached();
      return;
    }

    const delay = this.calculateDelay(this.state.attempt);
    this.state.delay = delay;

    this.emit('reconnecting', this.state.attempt + 1, delay);

    this.state.timerId = setTimeout(() => {
      this.attemptReconnect();
    }, delay);
  }

  /**
   * Attempt to reconnect
   */
  private async attemptReconnect(): Promise<void> {
    if (!this.state.isReconnecting) {
      return;
    }

    this.state.attempt++;

    try {
      await this.connectFn();

      // Check if still connected after async operation
      if (this.getConnectionState() === ConnectionState.CONNECTED) {
        this.handleReconnected();
      } else {
        this.scheduleReconnect();
      }
    } catch (_error) {
      // Connection failed, schedule next attempt
      this.scheduleReconnect();
    }
  }

  /**
   * Handle successful reconnection
   */
  private handleReconnected(): void {
    this.state.isReconnecting = false;
    this.state.attempt = 0;
    this.state.delay = this.options.initialDelay;
    this.clearTimer();
    this.emit('reconnected');
  }

  /**
   * Handle max attempts reached
   */
  private handleMaxAttemptsReached(): void {
    this.state.isReconnecting = false;
    this.clearTimer();

    const error = createConnectionError('failed', {
      message: `Failed to reconnect after ${this.options.maxAttempts} attempts`,
    });

    this.emit('failed', error);
  }

  /**
   * Stop reconnection process
   */
  stopReconnecting(): void {
    this.state.isReconnecting = false;
    this.clearTimer();
    this.state = this.createInitialState();
  }

  /**
   * Reset the reconnection state (e.g., after manual disconnect)
   */
  reset(): void {
    this.stopReconnecting();
  }

  /**
   * Clear the reconnection timer
   */
  private clearTimer(): void {
    if (this.state.timerId) {
      clearTimeout(this.state.timerId);
      this.state.timerId = undefined;
    }
  }

  /**
   * Get current reconnection state
   */
  getState(): Readonly<ReconnectState> {
    return { ...this.state };
  }

  /**
   * Check if currently reconnecting
   */
  isReconnecting(): boolean {
    return this.state.isReconnecting;
  }

  /**
   * Get current attempt number
   */
  getCurrentAttempt(): number {
    return this.state.attempt;
  }

  /**
   * Get next delay
   */
  getNextDelay(): number {
    return this.calculateDelay(this.state.attempt);
  }
}
