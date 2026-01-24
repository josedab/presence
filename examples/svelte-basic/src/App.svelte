<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { PresenceClient, ConnectionState, type Cursor } from '@presence/core';
  import {
    setPresenceClient,
    useRoom,
    useSelf,
    useOthers,
    usePresence,
    useCursors,
    Cursors,
  } from '@presence/svelte';

  // Custom presence type (using type alias for Record<string, unknown> compatibility)
  type MyPresence = {
    name: string;
    color: string;
    status?: string;
    [key: string]: unknown;
  }

  // Generate random color
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];
  const getRandomColor = () => colors[Math.floor(Math.random() * colors.length)];

  // Generate random name
  const names = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry'];
  const getRandomName = () => names[Math.floor(Math.random() * names.length)];

  // Create client
  const client = new PresenceClient({
    serverUrl: 'ws://localhost:3001',
  });

  // Set client in context
  setPresenceClient(client);

  // Get room store
  const { roomState, isConnected, error, join, leave } = useRoom<MyPresence>();

  // Get presence stores
  const self = useSelf<MyPresence>();
  const others = useOthers<MyPresence>();
  const { presence, updatePresence } = usePresence<MyPresence>();
  const { cursors, updateCursor } = useCursors<MyPresence>();

  const statuses = ['online', 'away', 'busy'];
  let connectionState = ConnectionState.DISCONNECTED;

  // Subscribe to connection state
  const unsubscribeConnection = client.onConnectionStateChange((state) => {
    connectionState = state;
  });

  onMount(async () => {
    // Join room with initial presence
    await join('demo-room', {
      initialPresence: {
        name: getRandomName(),
        color: getRandomColor(),
        status: 'online',
      },
    });
  });

  onDestroy(() => {
    unsubscribeConnection();
    leave();
  });

  function handlePointerMove(e: PointerEvent) {
    updateCursor({ x: e.clientX, y: e.clientY });
  }

  function handlePointerLeave() {
    updateCursor(null);
  }

  function setStatus(status: string) {
    updatePresence({ status } as Partial<MyPresence>);
  }

  // Reactive count of others
  $: othersCount = $others.length;
  $: totalUsers = othersCount + ($self ? 1 : 0);
</script>

<div
  class="app"
  on:pointermove={handlePointerMove}
  on:pointerleave={handlePointerLeave}
>
  <Cursors cursors={$cursors} />

  <header>
    <h1>Presence Svelte Demo</h1>
    <div class="status">
      <span class="dot" class:connected={$isConnected} class:disconnected={!$isConnected}></span>
      {$roomState}
    </div>
  </header>

  <section class="users">
    <h3>Users Online ({totalUsers})</h3>
    <div class="user-list">
      {#if $self}
        <span
          class="user-badge"
          style="background-color: {$self.presence.color}"
        >
          {$self.presence.name} (you)
        </span>
      {/if}
      {#each $others as user (user.id)}
        <span
          class="user-badge"
          style="background-color: {user.presence.color}"
        >
          {user.presence.name}
        </span>
      {/each}
    </div>
  </section>

  <section class="status-picker">
    <h3>Your Status</h3>
    <div class="status-buttons">
      {#each statuses as status}
        <button
          class="status-btn"
          class:active={$presence?.status === status}
          on:click={() => setStatus(status)}
        >
          {status}
        </button>
      {/each}
    </div>
  </section>

  <main>
    <p>Move your cursor around to see it shared with other users!</p>
    <p>Open this page in multiple browser tabs to test the collaboration.</p>
  </main>

  {#if $error}
    <div class="error">
      {$error.message}
    </div>
  {/if}
</div>

<style>
  .app {
    min-height: 100vh;
    font-family: system-ui, -apple-system, sans-serif;
  }

  header {
    padding: 16px;
    border-bottom: 1px solid #eee;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  header h1 {
    margin: 0;
    font-size: 24px;
  }

  .status {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .dot.connected {
    background-color: #4CAF50;
  }

  .dot.disconnected {
    background-color: #f44336;
  }

  .users, .status-picker {
    padding: 16px;
    border-bottom: 1px solid #eee;
  }

  .users h3, .status-picker h3 {
    margin: 0 0 8px 0;
  }

  .user-list {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .user-badge {
    color: white;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 12px;
  }

  .status-buttons {
    display: flex;
    gap: 8px;
  }

  .status-btn {
    padding: 8px 16px;
    border: 1px solid #ddd;
    border-radius: 4px;
    background: white;
    cursor: pointer;
  }

  .status-btn.active {
    border: 2px solid #4ECDC4;
    background: #e8f8f7;
  }

  main {
    padding: 16px;
  }

  .error {
    padding: 16px;
    background: #fee;
    color: #c00;
  }
</style>
