# Troubleshooting Guide

This guide covers common issues and solutions when working with Presence.

## Connection Issues

### WebSocket connection fails

**Symptoms:**
- `ConnectionError: Failed to connect to server`
- Connection stays in "connecting" state indefinitely

**Solutions:**

1. **Verify server URL format:**
   ```typescript
   // Correct - use wss:// for secure connections
   const client = createPresenceClient({
     serverUrl: 'wss://your-server.com',
   });

   // For local development, use ws://
   const client = createPresenceClient({
     serverUrl: 'ws://localhost:3000',
   });
   ```

2. **Check server is running:**
   ```bash
   # Start the development server
   pnpm --filter @presence/server dev
   ```

3. **Verify CORS configuration** if connecting from a browser:
   - Ensure your server allows connections from your client's origin

### Connection drops frequently

**Symptoms:**
- Frequent reconnections
- "reconnecting" status appears often

**Solutions:**

1. **Check network stability** - Presence includes automatic reconnection, but unstable networks can cause frequent drops

2. **Adjust reconnection settings:**
   ```typescript
   const client = createPresenceClient({
     serverUrl: 'wss://your-server.com',
     reconnectOptions: {
       maxRetries: 10,
       baseDelay: 1000,
       maxDelay: 30000,
     },
   });
   ```

3. **Check server logs** for any errors or rate limiting

## Authentication Issues

### "Unauthorized" error when connecting

**Symptoms:**
- `AuthenticationError: Invalid or expired token`

**Solutions:**

1. **Verify API key is correct:**
   ```typescript
   const client = createPresenceClient({
     serverUrl: 'wss://your-server.com',
     apiKey: process.env.PRESENCE_API_KEY, // Ensure this is set
   });
   ```

2. **Check token expiration** if using JWT authentication

3. **Verify the token** includes required claims (`userId`, `exp`, etc.)

## Room Issues

### Cannot join room

**Symptoms:**
- `RoomError: Failed to join room`
- Room state stuck in "connecting"

**Solutions:**

1. **Check room permissions** - Verify your token has access to the room

2. **Verify room ID format:**
   ```typescript
   // Room IDs should be alphanumeric with optional hyphens/underscores
   const room = await client.enter('my-room-123');
   ```

3. **Check for existing room session** - Ensure you're not trying to join a room you're already in

### Presence updates not syncing

**Symptoms:**
- Other users don't see your presence updates
- `useOthers()` returns stale data

**Solutions:**

1. **Verify room is connected:**
   ```typescript
   // React
   const { status } = useRoom();
   if (status !== 'connected') {
     console.log('Room not connected yet');
   }

   // Core
   if (room.getStatus() !== 'connected') {
     console.log('Room not connected yet');
   }
   ```

2. **Check throttling** - Presence updates are throttled by default (100ms). Rapid updates may be batched.

3. **Verify presence data format:**
   ```typescript
   // Good - serializable data
   room.updatePresence({ name: 'Alice', status: 'active' });

   // Bad - non-serializable data
   room.updatePresence({ callback: () => {} }); // Functions won't sync
   ```

### Cursors not appearing

**Symptoms:**
- Cursor updates not visible to other users
- `useCursors()` returns empty map

**Solutions:**

1. **Ensure cursor tracking is enabled:**
   ```typescript
   // React
   const { cursors, updateCursor } = useCursors({ throttleMs: 50 });

   // Update cursor on mouse move
   <div onPointerMove={(e) => updateCursor({ x: e.clientX, y: e.clientY })}>
   ```

2. **Check cursor container positioning:**
   ```css
   /* Cursors container should be positioned absolutely/fixed */
   .cursors-container {
     position: fixed;
     inset: 0;
     pointer-events: none;
     z-index: 9999;
   }
   ```

3. **Verify cursor interpolation settings:**
   ```typescript
   const { cursors } = useInterpolatedCursors({
     interpolate: true,
     smoothing: 0.1,
   });
   ```

## Data Sync Issues

### CRDT data not syncing

**Symptoms:**
- Document changes not visible to other users
- `useMap()` or `useArray()` return stale data

**Solutions:**

1. **Ensure you're using the CRDT operations correctly:**
   ```typescript
   // React - useMap
   const { map, set, delete: del } = useMap('myMap');

   // Correct - use the provided methods
   set('key', 'value');

   // Incorrect - directly modifying won't sync
   map.set('key', 'value');
   ```

2. **Check document initialization:**
   ```typescript
   const room = await client.enter('room', {
     initialPresence: {},
     // Ensure sync is enabled
   });
   ```

3. **Verify WebSocket connection** is stable during operations

### Undo/Redo not working

**Symptoms:**
- `undo()` or `redo()` don't revert changes
- `canUndo`/`canRedo` always false

**Solutions:**

1. **Ensure operations are tracked:**
   ```typescript
   const { undo, redo, canUndo, canRedo } = useUndoManager();

   // Only CRDT operations are tracked
   // Direct state modifications aren't tracked
   ```

2. **Check undo manager scope** - Undo/redo is scoped to the current user's operations

## React-Specific Issues

### "No PresenceProvider found" error

**Solutions:**
```tsx
// Ensure components are wrapped with providers
function App() {
  return (
    <PresenceProvider serverUrl="wss://server.com" apiKey="key">
      <RoomProvider roomId="my-room" initialPresence={{ name: 'User' }}>
        <MyComponent /> {/* Hooks work here */}
      </RoomProvider>
    </PresenceProvider>
  );
}
```

### Hooks causing infinite re-renders

**Solutions:**

1. **Memoize callbacks:**
   ```typescript
   const handleOthersChange = useCallback((others) => {
     // Handle change
   }, []);
   ```

2. **Use selector functions for derived data:**
   ```typescript
   // Better - returns stable reference
   const count = useOthersCount();

   // Avoid - creates new array each render
   const count = useOthers().length;
   ```

## Vue-Specific Issues

### Composables not reactive

**Solutions:**
```typescript
// Ensure you're destructuring refs correctly
const { others } = useOthers();

// Access value with .value in script
console.log(others.value);

// In template, refs are auto-unwrapped
<template>
  <div v-for="user in others" :key="user.id">
    {{ user.presence.name }}
  </div>
</template>
```

## Svelte-Specific Issues

### Store subscriptions not updating

**Solutions:**
```svelte
<script>
  import { useOthers } from '@presence/svelte';

  const others = useOthers();

  // Use $ prefix to subscribe to store
  $: console.log('Others:', $others);
</script>

{#each $others as user (user.id)}
  <span>{user.presence.name}</span>
{/each}
```

## Performance Issues

### High memory usage

**Solutions:**

1. **Limit history size:**
   ```typescript
   const room = await client.enter('room', {
     maxUndoHistory: 100, // Limit undo stack
   });
   ```

2. **Clean up subscriptions:**
   ```typescript
   useEffect(() => {
     const unsubscribe = room.subscribe('others', handler);
     return () => unsubscribe(); // Always clean up
   }, []);
   ```

3. **Use `useOthersMapped` for large rooms:**
   ```typescript
   // More efficient than useOthers for large rooms
   const others = useOthersMapped((user) => ({
     id: user.id,
     name: user.presence.name,
   }));
   ```

### Slow cursor updates

**Solutions:**

1. **Adjust throttle settings:**
   ```typescript
   const { updateCursor } = useCursors({
     throttleMs: 50, // Increase for slower updates, decrease for smoother
   });
   ```

2. **Use interpolated cursors** for smoother visual updates:
   ```typescript
   const { cursors } = useInterpolatedCursors({
     interpolate: true,
   });
   ```

## Build Issues

### TypeScript errors with Presence types

**Solutions:**

1. **Ensure TypeScript is >= 5.0:**
   ```json
   {
     "devDependencies": {
       "typescript": "^5.6.0"
     }
   }
   ```

2. **Add presence types to tsconfig.json:**
   ```json
   {
     "compilerOptions": {
       "moduleResolution": "bundler",
       "strict": true
     }
   }
   ```

### Bundle size too large

**Solutions:**

1. **Import only what you need:**
   ```typescript
   // Better - tree-shakeable
   import { useOthers, useSelf } from '@presence/react';

   // Avoid - imports entire package
   import * as Presence from '@presence/react';
   ```

2. **Check for duplicate Yjs instances** - Ensure only one version of Yjs is bundled

## Getting Help

If you're still experiencing issues:

1. **Check the [GitHub Issues](https://github.com/presence/presence/issues)** for similar problems
2. **Search [Discussions](https://github.com/presence/presence/discussions)** for community solutions
3. **Open a new issue** with:
   - Presence package versions
   - Framework and version (React, Vue, Svelte)
   - Minimal reproduction code
   - Browser/Node.js version
   - Error messages and stack traces
