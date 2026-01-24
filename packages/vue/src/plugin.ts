import type { App, InjectionKey } from 'vue';
import {
  PresenceClient,
  type PresenceClientOptions,
  type Room,
} from '@presence/core';

export const PresenceClientKey: InjectionKey<PresenceClient> = Symbol('presence-client');
export const PresenceRoomKey: InjectionKey<Room<Record<string, unknown>>> = Symbol('presence-room');

export interface PresencePluginOptions extends PresenceClientOptions {
  /**
   * Auto-connect on plugin install
   * @default true
   */
  autoConnect?: boolean;
}

/**
 * Vue plugin for Presence.
 *
 * Usage:
 * ```ts
 * import { createApp } from 'vue';
 * import { PresencePlugin } from '@presence/vue';
 *
 * const app = createApp(App);
 * app.use(PresencePlugin, {
 *   serverUrl: 'wss://your-presence-server.com',
 *   authToken: 'your-auth-token',
 * });
 * ```
 */
export const PresencePlugin = {
  install(app: App, options: PresencePluginOptions) {
    const { autoConnect = true, ...clientOptions } = options;

    const client = new PresenceClient(clientOptions);

    if (autoConnect) {
      client.connect().catch((error) => {
        console.error('[Presence] Failed to connect:', error);
      });
    }

    app.provide(PresenceClientKey, client);

    // Add global property for Options API access
    app.config.globalProperties.$presence = client;

    // Cleanup on app unmount
    app.config.globalProperties.$onUnmounted?.(() => {
      client.disconnect();
    });
  },
};

/**
 * Create a Presence plugin with options.
 * Alternative to using PresencePlugin directly.
 */
export function createPresence(options: PresencePluginOptions) {
  return {
    install(app: App) {
      PresencePlugin.install(app, options);
    },
  };
}

// Augment Vue's global properties
declare module 'vue' {
  interface ComponentCustomProperties {
    $presence: PresenceClient;
  }
}
