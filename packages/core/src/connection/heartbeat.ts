import { MessageType } from '@presence/shared';

import { EventEmitter } from '../utils/event-emitter';

interface HeartbeatEvents {
  ping: [];
  pong: [];
  timeout: [];
  [key: string]: unknown[];
}

export interface HeartbeatOptions {
  /**
   * Interval between heartbeat pings in ms
   */
  interval: number;

  /**
   * Timeout for pong response in ms
   */
  timeout: number;
}

const DEFAULT_OPTIONS: HeartbeatOptions = {
  interval: 30000,
  timeout: 10000,
};

export class HeartbeatManager extends EventEmitter<HeartbeatEvents> {
  private options: HeartbeatOptions;
  private sendFn: (data: Uint8Array) => void;
  private pingIntervalId: ReturnType<typeof setInterval> | null = null;
  private pongTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private lastPongTime: number = 0;
  private isWaitingForPong: boolean = false;

  constructor(options: Partial<HeartbeatOptions>, sendFn: (data: Uint8Array) => void) {
    super();
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.sendFn = sendFn;
  }

  /**
   * Start the heartbeat loop
   */
  start(): void {
    this.stop(); // Clear any existing timers

    this.lastPongTime = Date.now();
    this.isWaitingForPong = false;

    this.pingIntervalId = setInterval(() => {
      this.sendPing();
    }, this.options.interval);
  }

  /**
   * Stop the heartbeat loop
   */
  stop(): void {
    if (this.pingIntervalId) {
      clearInterval(this.pingIntervalId);
      this.pingIntervalId = null;
    }

    if (this.pongTimeoutId) {
      clearTimeout(this.pongTimeoutId);
      this.pongTimeoutId = null;
    }

    this.isWaitingForPong = false;
  }

  /**
   * Send a ping message
   */
  private sendPing(): void {
    if (this.isWaitingForPong) {
      // Still waiting for previous pong, connection might be dead
      this.handleTimeout();
      return;
    }

    this.isWaitingForPong = true;
    this.emit('ping');

    // Create ping message
    const pingMessage = new Uint8Array([MessageType.PING]);
    this.sendFn(pingMessage);

    // Set timeout for pong
    this.pongTimeoutId = setTimeout(() => {
      if (this.isWaitingForPong) {
        this.handleTimeout();
      }
    }, this.options.timeout);
  }

  /**
   * Handle received pong message
   */
  receivePong(): void {
    this.isWaitingForPong = false;
    this.lastPongTime = Date.now();

    if (this.pongTimeoutId) {
      clearTimeout(this.pongTimeoutId);
      this.pongTimeoutId = null;
    }

    this.emit('pong');
  }

  /**
   * Handle timeout (no pong received)
   */
  private handleTimeout(): void {
    this.isWaitingForPong = false;
    this.stop();
    this.emit('timeout');
  }

  /**
   * Get time since last pong
   */
  getTimeSinceLastPong(): number {
    return Date.now() - this.lastPongTime;
  }

  /**
   * Check if heartbeat is active
   */
  isActive(): boolean {
    return this.pingIntervalId !== null;
  }

  /**
   * Check if waiting for pong
   */
  isWaiting(): boolean {
    return this.isWaitingForPong;
  }

  /**
   * Update options (will restart if active)
   */
  updateOptions(options: Partial<HeartbeatOptions>): void {
    const wasActive = this.isActive();
    this.stop();
    this.options = { ...this.options, ...options };
    if (wasActive) {
      this.start();
    }
  }
}

/**
 * Create a pong response message
 */
export function createPongMessage(): Uint8Array {
  return new Uint8Array([MessageType.PONG]);
}

/**
 * Check if a message is a ping
 */
export function isPingMessage(data: Uint8Array): boolean {
  return data.length >= 1 && data[0] === MessageType.PING;
}

/**
 * Check if a message is a pong
 */
export function isPongMessage(data: Uint8Array): boolean {
  return data.length >= 1 && data[0] === MessageType.PONG;
}
