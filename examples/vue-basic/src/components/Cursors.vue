<script setup lang="ts">
import type { CursorType as Cursor } from '@presence/vue';

defineProps<{
  cursors: Map<string, Cursor>;
}>();

// Helper to get user info from cursor
function getCursorColor(cursor: Cursor): string {
  return (cursor.user?.presence as Record<string, unknown>)?.color as string || '#666';
}

function getCursorName(cursor: Cursor): string | undefined {
  return (cursor.user?.presence as Record<string, unknown>)?.name as string | undefined;
}
</script>

<template>
  <div class="cursors">
    <div
      v-for="[userId, cursor] in cursors"
      :key="userId"
      class="cursor"
      :style="{
        transform: `translate(${cursor.x}px, ${cursor.y}px)`,
        '--cursor-color': getCursorColor(cursor),
      }"
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M5.65376 12.4563L0.999512 3.0001L10.1112 7.65385L12.0005 11.9999L5.65376 12.4563Z"
          fill="var(--cursor-color)"
        />
        <path
          d="M5.65376 12.4563L0.999512 3.0001L10.1112 7.65385M5.65376 12.4563L12.0005 11.9999L10.1112 7.65385M5.65376 12.4563L10.1112 7.65385"
          stroke="white"
          stroke-width="1.5"
        />
      </svg>
      <span v-if="getCursorName(cursor)" class="cursor-label">
        {{ getCursorName(cursor) }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.cursors {
  position: fixed;
  top: 0;
  left: 0;
  pointer-events: none;
  z-index: 9999;
}

.cursor {
  position: absolute;
  top: 0;
  left: 0;
  will-change: transform;
  transition: transform 50ms linear;
}

.cursor-label {
  position: absolute;
  top: 20px;
  left: 10px;
  background: var(--cursor-color);
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
  white-space: nowrap;
}
</style>
