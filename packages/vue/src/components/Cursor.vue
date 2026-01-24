<script setup lang="ts">
import { computed } from 'vue';
import type { Cursor } from '@presence/core';

interface Props {
  cursor: Cursor;
  color?: string;
  name?: string;
  size?: number;
}

const props = withDefaults(defineProps<Props>(), {
  color: '#000000',
  size: 20,
});

const style = computed(() => ({
  position: 'absolute' as const,
  left: `${props.cursor.x}px`,
  top: `${props.cursor.y}px`,
  pointerEvents: 'none' as const,
  zIndex: 9999,
  transform: 'translate(-2px, -2px)',
}));

const svgStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
}));

const labelStyle = computed(() => ({
  backgroundColor: props.color,
  color: 'white',
  padding: '2px 6px',
  borderRadius: '4px',
  fontSize: '12px',
  marginLeft: '8px',
  marginTop: '12px',
  whiteSpace: 'nowrap' as const,
}));
</script>

<template>
  <div :style="style">
    <svg :style="svgStyle" viewBox="0 0 24 24" fill="none">
      <path
        d="M5.65376 12.4561L11.9999 3.09668L18.3462 12.4561H5.65376Z"
        :fill="color"
        :stroke="color"
        stroke-width="2"
        transform="rotate(-45 12 12)"
      />
    </svg>
    <div v-if="name" :style="labelStyle">
      {{ name }}
    </div>
  </div>
</template>
