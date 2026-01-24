# Svelte Basic Example

A minimal example demonstrating real-time collaboration with `@presence/svelte`.

## Features

- Real-time cursor tracking
- User presence display
- Room connection status

## Getting Started

### Prerequisites

Make sure you have built the packages from the monorepo root:

```bash
# From the monorepo root
pnpm install
pnpm build
```

### Running the Example

```bash
# From this directory
pnpm dev
```

Or from the monorepo root:

```bash
pnpm --filter svelte-basic dev
```

The app will be available at `http://localhost:5173`.

### Running with the Server

To test with a real backend:

1. Start the Presence server:

   ```bash
   pnpm --filter @presence/server dev
   ```

2. Update the `serverUrl` in the example to point to `ws://localhost:3000`

3. Open multiple browser tabs to see real-time collaboration

## Code Overview

```svelte
<script>
  import { PresenceProvider, RoomProvider, useOthers, useCursors } from '@presence/svelte';

  const others = useOthers();
  const { cursors, updateCursor } = useCursors();
</script>

<PresenceProvider serverUrl="ws://localhost:3000">
  <RoomProvider roomId="demo" initialPresence={{ name: 'User' }}>
    <!-- Your collaborative UI -->
  </RoomProvider>
</PresenceProvider>
```

## Learn More

- [@presence/svelte documentation](../../packages/svelte/README.md)
- [Presence documentation](../../README.md)
