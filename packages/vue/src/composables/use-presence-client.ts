import { inject, ref, onUnmounted, readonly, type Ref } from 'vue';
import { PresenceClient, ConnectionState } from '@presence/core';
import { PresenceClientKey } from '../plugin';

export interface UsePresenceClientReturn {
  /** The Presence client instance */
  client: PresenceClient | undefined;
  /** Current connection state */
  connectionState: Readonly<Ref<ConnectionState>>;
  /** Whether the client is connected */
  isConnected: Readonly<Ref<boolean>>;
  /** Connect to the server */
  connect: () => Promise<void>;
  /** Disconnect from the server */
  disconnect: () => void;
}

/**
 * Access the Presence client instance.
 * Must be used within a component where PresencePlugin is installed.
 *
 * @example
 * ```vue
 * <script setup>
 * import { usePresenceClient } from '@presence/vue';
 *
 * const { client, connectionState, isConnected, connect, disconnect } = usePresenceClient();
 * </script>
 * ```
 */
export function usePresenceClient(): UsePresenceClientReturn {
  const client = inject(PresenceClientKey);

  if (!client) {
    console.warn('[Presence] usePresenceClient() was called without a Presence plugin. Did you forget to install PresencePlugin?');
    return {
      client: undefined,
      connectionState: readonly(ref(ConnectionState.DISCONNECTED)),
      isConnected: readonly(ref(false)),
      connect: async () => {},
      disconnect: () => {},
    };
  }

  const connectionState = ref(client.connectionState);
  const isConnected = ref(connectionState.value === ConnectionState.CONNECTED);

  // Subscribe to connection state changes
  const unsubscribe = client.onConnectionStateChange((state) => {
    connectionState.value = state;
    isConnected.value = state === ConnectionState.CONNECTED;
  });

  onUnmounted(() => {
    unsubscribe();
  });

  return {
    client,
    connectionState: readonly(connectionState),
    isConnected: readonly(isConnected),
    connect: () => client.connect(),
    disconnect: () => client.disconnect(),
  };
}
