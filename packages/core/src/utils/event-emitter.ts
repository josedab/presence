import type { IEventEmitter } from '../types/events';

type EventCallback = (...args: unknown[]) => void;

/**
 * Simple, type-safe event emitter implementation
 */
export class EventEmitter<TEvents extends Record<string, unknown[]>>
  implements IEventEmitter<TEvents>
{
  private listeners = new Map<keyof TEvents, Set<EventCallback>>();
  private onceListeners = new Map<keyof TEvents, Set<EventCallback>>();

  /**
   * Add an event listener
   *
   * @param event - Event name
   * @param callback - Event handler
   * @returns Unsubscribe function
   */
  on<K extends keyof TEvents>(event: K, callback: (...args: TEvents[K]) => void): () => void {
    let eventListeners = this.listeners.get(event);
    if (!eventListeners) {
      eventListeners = new Set();
      this.listeners.set(event, eventListeners);
    }
    eventListeners.add(callback as EventCallback);

    return () => this.off(event, callback);
  }

  /**
   * Add a one-time event listener
   *
   * @param event - Event name
   * @param callback - Event handler
   * @returns Unsubscribe function
   */
  once<K extends keyof TEvents>(event: K, callback: (...args: TEvents[K]) => void): () => void {
    let eventListeners = this.onceListeners.get(event);
    if (!eventListeners) {
      eventListeners = new Set();
      this.onceListeners.set(event, eventListeners);
    }
    eventListeners.add(callback as EventCallback);

    return () => {
      const listeners = this.onceListeners.get(event);
      if (listeners) {
        listeners.delete(callback as EventCallback);
      }
    };
  }

  /**
   * Remove an event listener
   *
   * @param event - Event name
   * @param callback - Event handler to remove
   */
  off<K extends keyof TEvents>(event: K, callback: (...args: TEvents[K]) => void): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      listeners.delete(callback as EventCallback);
      if (listeners.size === 0) {
        this.listeners.delete(event);
      }
    }

    const onceListeners = this.onceListeners.get(event);
    if (onceListeners) {
      onceListeners.delete(callback as EventCallback);
      if (onceListeners.size === 0) {
        this.onceListeners.delete(event);
      }
    }
  }

  /**
   * Emit an event
   *
   * @param event - Event name
   * @param args - Event arguments
   */
  emit<K extends keyof TEvents>(event: K, ...args: TEvents[K]): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      for (const callback of listeners) {
        try {
          callback(...args);
        } catch (error) {
          console.error(`Error in event listener for "${String(event)}":`, error);
        }
      }
    }

    const onceListeners = this.onceListeners.get(event);
    if (onceListeners) {
      const callbacks = [...onceListeners];
      onceListeners.clear();
      this.onceListeners.delete(event);

      for (const callback of callbacks) {
        try {
          callback(...args);
        } catch (error) {
          console.error(`Error in once listener for "${String(event)}":`, error);
        }
      }
    }
  }

  /**
   * Remove all listeners for an event (or all events)
   *
   * @param event - Event name (optional, removes all if not provided)
   */
  removeAllListeners<K extends keyof TEvents>(event?: K): void {
    if (event !== undefined) {
      this.listeners.delete(event);
      this.onceListeners.delete(event);
    } else {
      this.listeners.clear();
      this.onceListeners.clear();
    }
  }

  /**
   * Get the number of listeners for an event
   *
   * @param event - Event name
   * @returns Number of listeners
   */
  listenerCount<K extends keyof TEvents>(event: K): number {
    const listeners = this.listeners.get(event)?.size ?? 0;
    const onceListeners = this.onceListeners.get(event)?.size ?? 0;
    return listeners + onceListeners;
  }

  /**
   * Check if there are any listeners for an event
   *
   * @param event - Event name
   * @returns True if there are listeners
   */
  hasListeners<K extends keyof TEvents>(event: K): boolean {
    return this.listenerCount(event) > 0;
  }
}
