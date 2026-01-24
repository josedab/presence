import { type Room, type IRoom, RoomState, ConnectionState } from '@presence/core';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useMemo,
  type ReactNode,
} from 'react';

import { usePresenceClient } from './presence-context';

export interface RoomContextValue<TPresence extends Record<string, unknown>> {
  room: IRoom<TPresence> | null;
  roomState: RoomState;
  error: Error | null;
  isConnected: boolean;
  isSynced: boolean;
}

const RoomContext = createContext<RoomContextValue<Record<string, unknown>> | null>(null);

export interface RoomProviderProps<TPresence extends Record<string, unknown>> {
  roomId: string;
  children: ReactNode;
  initialPresence?: TPresence;
  timeout?: number;
  onError?: (error: Error) => void;
}

export function RoomProvider<TPresence extends Record<string, unknown> = Record<string, unknown>>({
  roomId,
  children,
  initialPresence,
  timeout = 10000,
  onError,
}: RoomProviderProps<TPresence>) {
  const { client, connectionState } = usePresenceClient();
  const [room, setRoom] = useState<IRoom<TPresence> | null>(null);
  const [roomState, setRoomState] = useState<RoomState>(RoomState.CONNECTING);
  const [error, setError] = useState<Error | null>(null);
  const [isSynced, setIsSynced] = useState(false);
  const joiningRef = useRef(false);

  useEffect(() => {
    // Only try to join when connected
    if (connectionState !== ConnectionState.CONNECTED) {
      return undefined;
    }

    // Prevent duplicate joins
    if (joiningRef.current) {
      return undefined;
    }

    joiningRef.current = true;

    const joinRoom = async () => {
      try {
        const joinedRoom = await client.enter<TPresence>(roomId, {
          initialPresence,
          timeout,
        });

        setRoom(joinedRoom);
        setError(null);

        // Subscribe to room events
        const unsubscribeStatus = joinedRoom.subscribe('status', (state) => {
          setRoomState(state);
        });

        const unsubscribeError = joinedRoom.subscribe('error', (err) => {
          setError(err);
          onError?.(err);
        });

        // Check if synced
        if ('isSynced' in joinedRoom && typeof joinedRoom.isSynced === 'function') {
          setIsSynced((joinedRoom as Room<TPresence>).isSynced());
        }

        return () => {
          unsubscribeStatus();
          unsubscribeError();
        };
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        onError?.(error);
        joiningRef.current = false;
        return undefined;
      }
    };

    let cleanup: (() => void) | undefined;
    joinRoom().then((c) => {
      cleanup = c;
    });

    return () => {
      cleanup?.();
      if (room) {
        room.leave().catch(console.error);
      }
      joiningRef.current = false;
    };
  }, [client, connectionState, roomId]); // Only re-run when these change

  const value = useMemo(
    () => ({
      room,
      roomState,
      error,
      isConnected: roomState === RoomState.CONNECTED,
      isSynced,
    }),
    [room, roomState, error, isSynced]
  );

  return (
    <RoomContext.Provider value={value as RoomContextValue<Record<string, unknown>>}>
      {children}
    </RoomContext.Provider>
  );
}

export function useRoomContext<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>(): RoomContextValue<TPresence> {
  const context = useContext(RoomContext);
  if (!context) {
    throw new Error('useRoomContext must be used within a RoomProvider');
  }
  return context as RoomContextValue<TPresence>;
}

export { RoomContext };
