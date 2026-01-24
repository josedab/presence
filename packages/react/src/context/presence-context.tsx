import {
  createPresenceClient,
  type PresenceClient,
  type PresenceClientOptions,
  ConnectionState,
} from '@presence/core';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useMemo,
  type ReactNode,
} from 'react';

export interface PresenceContextValue {
  client: PresenceClient;
  connectionState: ConnectionState;
}

const PresenceContext = createContext<PresenceContextValue | null>(null);

export interface PresenceProviderProps extends Omit<PresenceClientOptions, 'clientId'> {
  children: ReactNode;
  clientId?: string;
}

export function PresenceProvider({
  children,
  serverUrl,
  token,
  apiKey,
  clientId,
  autoReconnect = true,
  maxReconnectAttempts = 10,
  reconnectInterval = 1000,
  maxReconnectInterval = 30000,
  heartbeatInterval = 30000,
}: PresenceProviderProps) {
  const clientRef = useRef<PresenceClient | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>(
    ConnectionState.DISCONNECTED
  );

  // Create client on mount
  if (!clientRef.current) {
    clientRef.current = createPresenceClient({
      serverUrl,
      token,
      apiKey,
      clientId,
      autoReconnect,
      maxReconnectAttempts,
      reconnectInterval,
      maxReconnectInterval,
      heartbeatInterval,
    });
  }

  const client = clientRef.current;

  useEffect(() => {
    // Subscribe to connection state changes
    const unsubscribe = client.onConnectionStateChange((state) => {
      setConnectionState(state);
    });

    // Connect on mount
    client.connect().catch((error) => {
      console.error('Failed to connect:', error);
    });

    return () => {
      unsubscribe();
      client.destroy();
    };
  }, [client]);

  const value = useMemo(
    () => ({
      client,
      connectionState,
    }),
    [client, connectionState]
  );

  return <PresenceContext.Provider value={value}>{children}</PresenceContext.Provider>;
}

export function usePresenceClient(): PresenceContextValue {
  const context = useContext(PresenceContext);
  if (!context) {
    throw new Error('usePresenceClient must be used within a PresenceProvider');
  }
  return context;
}

export { PresenceContext };
