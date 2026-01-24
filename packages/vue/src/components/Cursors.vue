<script setup lang="ts">
import { computed } from 'vue';
import type { Cursor } from '@presence/core';
import { useCursors } from '../composables/use-cursors';
import { useOthers } from '../composables/use-others';
import CursorComponent from './Cursor.vue';

interface Props {
  /**
   * Enable cursor interpolation for smooth rendering
   * @default true
   */
  interpolate?: boolean;
  /**
   * Custom colors for cursors. Maps user ID to color.
   */
  colors?: Record<string, string>;
  /**
   * Show user names next to cursors
   * @default true
   */
  showNames?: boolean;
  /**
   * Cursor size in pixels
   * @default 20
   */
  size?: number;
}

interface CursorWithUser {
  userId: string;
  cursor: Cursor;
  color: string;
  name: string | undefined;
}

const props = withDefaults(defineProps<Props>(), {
  interpolate: true,
  showNames: true,
  size: 20,
});

const { cursors } = useCursors({ interpolate: props.interpolate });
const { others } = useOthers();

// Default color palette
const defaultColors = [
  '#E57373', '#F06292', '#BA68C8', '#9575CD',
  '#7986CB', '#64B5F6', '#4FC3F7', '#4DD0E1',
  '#4DB6AC', '#81C784', '#AED581', '#DCE775',
  '#FFD54F', '#FFB74D', '#FF8A65', '#A1887F',
];

function getColorForUser(userId: string, index: number): string {
  const customColor = props.colors?.[userId];
  if (customColor) {
    return customColor;
  }
  return defaultColors[index % defaultColors.length] ?? '#9E9E9E';
}

function getUserName(userId: string): string | undefined {
  const user = others.value.find((u) => u.id === userId);
  return (user?.presence as Record<string, unknown> | undefined)?.name as string | undefined;
}

const cursorsWithUsers = computed<CursorWithUser[]>(() => {
  const result: CursorWithUser[] = [];
  let index = 0;

  for (const [userId, cursor] of cursors.value) {
    result.push({
      userId,
      cursor,
      color: getColorForUser(userId, index),
      name: props.showNames ? getUserName(userId) : undefined,
    });
    index++;
  }

  return result;
});
</script>

<template>
  <div class="presence-cursors">
    <CursorComponent
      v-for="item in cursorsWithUsers"
      :key="item.userId"
      :cursor="item.cursor"
      :color="item.color"
      :name="item.name"
      :size="size"
    />
    <slot />
  </div>
</template>

<style scoped>
.presence-cursors {
  position: relative;
  width: 100%;
  height: 100%;
}
</style>
