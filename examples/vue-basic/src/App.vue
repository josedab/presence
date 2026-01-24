<script setup lang="ts">
import { useRoom, useOthers, useSelf, useCursors, usePresence } from '@presence/vue';
import Cursors from './components/Cursors.vue';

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

// Join room with initial presence
const { roomState, isConnected, error } = useRoom<MyPresence>('demo-room', {
  initialPresence: {
    name: getRandomName(),
    color: getRandomColor(),
    status: 'online',
  },
});

// Get self and others
const { self } = useSelf<MyPresence>();
const { others, count } = useOthers<MyPresence>();

// Get presence controls
const { presence, updatePresence } = usePresence<MyPresence>();

// Get cursors
const { cursors, updateCursor } = useCursors<MyPresence>();

const statuses = ['online', 'away', 'busy'];

function handlePointerMove(e: PointerEvent) {
  updateCursor({ x: e.clientX, y: e.clientY });
}

function handlePointerLeave() {
  updateCursor(null);
}

function setStatus(status: string) {
  updatePresence({ status } as Partial<MyPresence>);
}
</script>

<template>
  <div
    class="app"
    @pointermove="handlePointerMove"
    @pointerleave="handlePointerLeave"
  >
    <Cursors :cursors="cursors" />

    <header>
      <h1>Presence Vue Demo</h1>
      <div class="status">
        <span :class="['dot', isConnected ? 'connected' : 'disconnected']"></span>
        {{ roomState }}
      </div>
    </header>

    <section class="users">
      <h3>Users Online ({{ count + 1 }})</h3>
      <div class="user-list">
        <span
          v-if="self"
          class="user-badge"
          :style="{ backgroundColor: self.presence.color }"
        >
          {{ self.presence.name }} (you)
        </span>
        <span
          v-for="user in others"
          :key="user.id"
          class="user-badge"
          :style="{ backgroundColor: user.presence.color }"
        >
          {{ user.presence.name }}
        </span>
      </div>
    </section>

    <section class="status-picker">
      <h3>Your Status</h3>
      <div class="status-buttons">
        <button
          v-for="status in statuses"
          :key="status"
          :class="['status-btn', { active: presence?.status === status }]"
          @click="setStatus(status)"
        >
          {{ status }}
        </button>
      </div>
    </section>

    <main>
      <p>Move your cursor around to see it shared with other users!</p>
      <p>Open this page in multiple browser tabs to test the collaboration.</p>
    </main>

    <div v-if="error" class="error">
      {{ error.message }}
    </div>
  </div>
</template>

<style scoped>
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
