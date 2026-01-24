import { writable, derived, type Readable } from 'svelte/store';
import { PresenceClient, ConnectionState, type PresenceClientOptions } from '@presence/core';
import { getPresenceClient } from '../context';

export interface ClientStore extends Readable<PresenceClient | undefined> {
  /** Current connection state */
  connectionState: Readable<ConnectionState>;
  /** Whether the client is connected */
  isConnected: Readable<boolean>;
  /** Connect to the server */
  connect: () => Promise<void>;
  /** Disconnect from the server */
  disconnect: () => void;
}

/**
 * Create a client store that tracks connection state.
 *
 * @param options - Client options (if creating a new client)
 * @returns Client store with connection state and methods
 *
 * @example
 * ```svelte
 * <script>
 *   import { createClientStore } from '@presence/svelte';
 *
 *   const client = createClientStore({
 *     serverUrl: 'wss://your-server.com',
 *   });
 *
 *   $: console.log('Connected:', $client.isConnected);
 * </script>
 * ```
 */
export function createClientStore(options?: PresenceClientOptions): ClientStore {
  // Try to get existing client from context, or create new one
  const existingClient = getPresenceClient();
  const client = existingClient ?? (options ? new PresenceClient(options) : undefined);

  const clientStore = writable<PresenceClient | undefined>(client);
  const connectionState = writable<ConnectionState>(
    client?.connectionState ?? ConnectionState.DISCONNECTED
  );

  let unsubscribe: (() => void) | null = null;

  // Subscribe to connection state changes
  if (client) {
    unsubscribe = client.onConnectionStateChange((state) => {
      connectionState.set(state);
    });
  }

  const isConnected = derived(connectionState, ($state) => $state === ConnectionState.CONNECTED);

  return {
    subscribe: clientStore.subscribe,
    connectionState: { subscribe: connectionState.subscribe },
    isConnected,
    connect: async () => {
      const currentClient = client;
      if (currentClient) {
        await currentClient.connect();
      }
    },
    disconnect: () => {
      unsubscribe?.();
      client?.disconnect();
    },
  };
}

/**
 * Use the client from context.
 * Must be used within a component where the client is provided.
 */
export function useClient(): ClientStore {
  const client = getPresenceClient();

  if (!client) {
    console.warn(
      '[Presence] useClient() was called without a Presence client. Did you forget to set it in context?'
    );
    const connectionState = writable<ConnectionState>(ConnectionState.DISCONNECTED);
    return {
      subscribe: writable<PresenceClient | undefined>(undefined).subscribe,
      connectionState: { subscribe: connectionState.subscribe },
      isConnected: derived(connectionState, () => false),
      connect: async () => {},
      disconnect: () => {},
    };
  }

  return createClientStore();
}
