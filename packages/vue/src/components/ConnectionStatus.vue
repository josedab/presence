<script setup lang="ts">
import { computed } from 'vue';
import { ConnectionState } from '@presence/core';
import { usePresenceClient } from '../composables/use-presence-client';

interface Props {
  /**
   * Show text label next to the indicator
   * @default true
   */
  showLabel?: boolean;
  /**
   * Size of the indicator dot in pixels
   * @default 8
   */
  size?: number;
  /**
   * Custom labels for each connection state
   */
  labels?: Partial<Record<ConnectionState, string>>;
}

const props = withDefaults(defineProps<Props>(), {
  showLabel: true,
  size: 8,
});

const { connectionState } = usePresenceClient();

const defaultLabels: Record<ConnectionState, string> = {
  [ConnectionState.DISCONNECTED]: 'Disconnected',
  [ConnectionState.CONNECTING]: 'Connecting...',
  [ConnectionState.CONNECTED]: 'Connected',
  [ConnectionState.RECONNECTING]: 'Reconnecting...',
  [ConnectionState.FAILED]: 'Connection Failed',
};

const statusColors: Record<ConnectionState, string> = {
  [ConnectionState.DISCONNECTED]: '#9E9E9E',
  [ConnectionState.CONNECTING]: '#FFC107',
  [ConnectionState.CONNECTED]: '#4CAF50',
  [ConnectionState.RECONNECTING]: '#FF9800',
  [ConnectionState.FAILED]: '#F44336',
};

const label = computed(() => {
  const state = connectionState.value;
  return props.labels?.[state] ?? defaultLabels[state];
});

const color = computed(() => statusColors[connectionState.value]);

const containerStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
};

const dotStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  borderRadius: '50%',
  backgroundColor: color.value,
  flexShrink: 0,
}));

const labelStyle = {
  fontSize: '14px',
  color: '#666',
};

const isPulsing = computed(() =>
  connectionState.value === ConnectionState.CONNECTING ||
  connectionState.value === ConnectionState.RECONNECTING
);
</script>

<template>
  <div :style="containerStyle" class="presence-connection-status">
    <span
      :style="dotStyle"
      :class="{ 'presence-pulse': isPulsing }"
      class="presence-status-dot"
    />
    <span v-if="showLabel" :style="labelStyle">
      {{ label }}
    </span>
  </div>
</template>

<style scoped>
@keyframes presence-pulse-animation {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.presence-pulse {
  animation: presence-pulse-animation 1.5s ease-in-out infinite;
}
</style>
