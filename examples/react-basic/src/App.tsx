import { useOthers, useSelf, useCursors, usePresence, RoomProvider, ConnectionStatus } from '@presence/react';

// Custom presence type (using type alias for Record<string, unknown> compatibility)
type MyPresence = {
  name: string;
  color: string;
  status?: string;
  [key: string]: unknown;
};

function Cursors() {
  const { cursors } = useCursors<MyPresence>();

  return (
    <>
      {Array.from(cursors.entries()).map(([userId, cursor]) => {
        if (cursor.user?.isSelf) return null;
        const presence = cursor.user?.presence as MyPresence | undefined;
        const name = presence?.name || 'Anonymous';
        const color = presence?.color || '#888';

        return (
          <div
            key={userId}
            style={{
              position: 'fixed',
              left: cursor.x,
              top: cursor.y,
              pointerEvents: 'none',
              transform: 'translate(-2px, -2px)',
              zIndex: 1000,
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill={color}
              stroke="white"
              strokeWidth="1.5"
            >
              <path d="M5.5 3.21V20.79C5.5 21.48 6.38 21.82 6.88 21.32L10.79 17.41L14.97 22.31C15.38 22.79 16.11 22.73 16.45 22.17L18.5 18.5L22.17 16.45C22.73 16.11 22.79 15.38 22.31 14.97L17.41 10.79L21.32 6.88C21.82 6.38 21.48 5.5 20.79 5.5H3.21C2.52 5.5 2.18 6.38 2.68 6.88L5.5 9.71V3.21Z" />
            </svg>
            <span
              style={{
                position: 'absolute',
                top: 20,
                left: 10,
                backgroundColor: color,
                color: 'white',
                padding: '2px 6px',
                borderRadius: 4,
                fontSize: 12,
                whiteSpace: 'nowrap',
              }}
            >
              {name}
            </span>
          </div>
        );
      })}
    </>
  );
}

function UserList() {
  const others = useOthers<MyPresence>();
  const self = useSelf<MyPresence>();

  return (
    <div style={{ padding: 16, borderBottom: '1px solid #eee' }}>
      <h3 style={{ margin: '0 0 8px 0' }}>Users Online</h3>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {self && (
          <span
            style={{
              backgroundColor: self.presence.color,
              color: 'white',
              padding: '4px 8px',
              borderRadius: 4,
              fontSize: 12,
            }}
          >
            {self.presence.name} (you)
          </span>
        )}
        {others.map((user) => (
          <span
            key={user.id}
            style={{
              backgroundColor: user.presence.color,
              color: 'white',
              padding: '4px 8px',
              borderRadius: 4,
              fontSize: 12,
            }}
          >
            {user.presence.name}
          </span>
        ))}
      </div>
    </div>
  );
}

function StatusIndicator() {
  const [presence, updatePresence] = usePresence<MyPresence>();

  const statuses = ['online', 'away', 'busy'];
  const currentStatus = presence?.status || 'online';

  return (
    <div style={{ padding: 16 }}>
      <h3 style={{ margin: '0 0 8px 0' }}>Your Status</h3>
      <div style={{ display: 'flex', gap: 8 }}>
        {statuses.map((status) => (
          <button
            key={status}
            onClick={() => updatePresence({ status } as Partial<MyPresence>)}
            style={{
              padding: '8px 16px',
              border: currentStatus === status ? '2px solid #4ECDC4' : '1px solid #ddd',
              borderRadius: 4,
              backgroundColor: currentStatus === status ? '#e8f8f7' : 'white',
              cursor: 'pointer',
            }}
          >
            {status}
          </button>
        ))}
      </div>
    </div>
  );
}

function RoomContent() {
  const { updateCursor } = useCursors<MyPresence>();

  return (
    <div
      style={{
        minHeight: '100vh',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
      onPointerMove={(e) => {
        updateCursor({ x: e.clientX, y: e.clientY });
      }}
      onPointerLeave={() => {
        updateCursor(null);
      }}
    >
      <Cursors />

      <header style={{ padding: 16, borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 24 }}>Presence Demo</h1>
        <ConnectionStatus />
      </header>

      <UserList />
      <StatusIndicator />

      <main style={{ padding: 16 }}>
        <p>Move your cursor around to see it shared with other users!</p>
        <p>Open this page in multiple browser tabs to test the collaboration.</p>
      </main>
    </div>
  );
}

// Generate random color
function getRandomColor() {
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];
  return colors[Math.floor(Math.random() * colors.length)];
}

// Generate random name
function getRandomName() {
  const names = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry'];
  return names[Math.floor(Math.random() * names.length)];
}

export default function App() {
  const initialPresence: MyPresence = {
    name: getRandomName(),
    color: getRandomColor(),
  };

  return (
    <RoomProvider<MyPresence>
      roomId="demo-room"
      initialPresence={initialPresence}
    >
      <RoomContent />
    </RoomProvider>
  );
}
