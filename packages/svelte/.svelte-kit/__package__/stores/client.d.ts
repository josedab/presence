import { type Readable } from 'svelte/store';
import { PresenceClient, ConnectionState, type PresenceClientOptions } from '@presence/core';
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
export declare function createClientStore(options?: PresenceClientOptions): ClientStore;
/**
 * Use the client from context.
 * Must be used within a component where the client is provided.
 */
export declare function useClient(): ClientStore;
//# sourceMappingURL=client.d.ts.map