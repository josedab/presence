# Quick Start

Get collaboration working in your app in 5 minutes.

## 1. Install

```bash
npm install @presence/react
```

## 2. Add Providers

```tsx
// App.tsx
import { PresenceProvider, RoomProvider } from '@presence/react';
import { Workspace } from './Workspace';

export function App() {
  return (
    <PresenceProvider
      serverUrl="wss://your-server.com"
      apiKey="your-api-key"
    >
      <RoomProvider
        roomId="workspace-1"
        initialPresence={{
          name: 'Anonymous',
          color: '#' + Math.floor(Math.random() * 16777215).toString(16),
        }}
      >
        <Workspace />
      </RoomProvider>
    </PresenceProvider>
  );
}
```

## 3. Show Who's Online

```tsx
// Workspace.tsx
import { useOthers, useSelf } from '@presence/react';

export function Workspace() {
  const others = useOthers();
  const self = useSelf();

  return (
    <div>
      <header>
        <span>You: {self?.presence.name}</span>
        <span>{others.length} others online</span>
      </header>

      <main>
        {/* Your app content */}
      </main>
    </div>
  );
}
```

## 4. Add Cursors

```tsx
import { useCursors, Cursors } from '@presence/react';

export function Workspace() {
  const { updateCursor } = useCursors();

  return (
    <div
      style={{ position: 'relative', height: '100vh' }}
      onPointerMove={(e) => updateCursor({ x: e.clientX, y: e.clientY })}
      onPointerLeave={() => updateCursor(null)}
    >
      <Cursors />
      {/* Your app content */}
    </div>
  );
}
```

## 5. Sync Data

```tsx
import { useMap } from '@presence/react';

export function SharedState() {
  const { map, set, delete: del } = useMap('settings');

  return (
    <div>
      <button onClick={() => set('theme', 'dark')}>
        Dark Mode
      </button>
      <button onClick={() => set('theme', 'light')}>
        Light Mode
      </button>
      <p>Current theme: {map.get('theme') || 'light'}</p>
    </div>
  );
}
```

## Complete Example

```tsx
import {
  PresenceProvider,
  RoomProvider,
  useOthers,
  useSelf,
  useCursors,
  Cursors,
  PresenceAvatars,
} from '@presence/react';

function App() {
  return (
    <PresenceProvider serverUrl="wss://your-server.com" apiKey="key">
      <RoomProvider roomId="demo" initialPresence={{ name: 'User' }}>
        <Collaboration />
      </RoomProvider>
    </PresenceProvider>
  );
}

function Collaboration() {
  const others = useOthers();
  const self = useSelf();
  const { updateCursor } = useCursors();

  return (
    <div
      style={{ height: '100vh', position: 'relative' }}
      onPointerMove={(e) => updateCursor({ x: e.clientX, y: e.clientY })}
    >
      {/* Avatars showing who's online */}
      <PresenceAvatars />

      {/* Cursors overlay */}
      <Cursors />

      {/* Your content */}
      <main>
        <h1>Collaborative Workspace</h1>
        <p>You are: {self?.presence.name}</p>
        <p>{others.length} other users here</p>
      </main>
    </div>
  );
}
```

## Next Steps

- [Rooms](/guide/rooms) - Multiple collaboration spaces
- [Presence](/guide/presence) - Custom presence data
- [Collaborative Data](/guide/collaborative-data) - Maps, arrays, text
- [Self-Hosting](/guide/self-hosting) - Run your own server
