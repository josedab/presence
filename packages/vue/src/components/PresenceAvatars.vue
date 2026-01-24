<script setup lang="ts">
import { computed } from 'vue';
import type { User } from '@presence/core';
import { useOthers } from '../composables/use-others';
import { useSelf } from '../composables/use-self';

interface Props {
  /**
   * Maximum number of avatars to show before truncating
   * @default 5
   */
  max?: number;
  /**
   * Size of avatars in pixels
   * @default 32
   */
  size?: number;
  /**
   * Show the current user's avatar
   * @default true
   */
  showSelf?: boolean;
  /**
   * Custom colors for avatars. Maps user ID to color.
   */
  colors?: Record<string, string>;
}

const props = withDefaults(defineProps<Props>(), {
  max: 5,
  size: 32,
  showSelf: true,
});

const { others } = useOthers();
const { self } = useSelf();

// Default color palette
const defaultColors = [
  '#E57373', '#F06292', '#BA68C8', '#9575CD',
  '#7986CB', '#64B5F6', '#4FC3F7', '#4DD0E1',
  '#4DB6AC', '#81C784', '#AED581', '#DCE775',
];

function getColorForUser(userId: string, index: number): string {
  const customColor = props.colors?.[userId];
  if (customColor) {
    return customColor;
  }
  return defaultColors[index % defaultColors.length] ?? '#9E9E9E';
}

function getInitials(name: string | undefined): string {
  if (!name) return '?';
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function getUserInfo(user: User<Record<string, unknown>>): { name?: string; avatar?: string } {
  const presence = user.presence;
  return {
    name: presence?.name as string | undefined,
    avatar: presence?.avatar as string | undefined,
  };
}

const displayedUsers = computed(() => {
  const users: Array<{
    id: string;
    isSelf: boolean;
    name?: string;
    avatar?: string;
    color: string;
  }> = [];

  // Add self first if enabled
  if (props.showSelf && self.value) {
    const info = getUserInfo(self.value);
    users.push({
      id: self.value.id,
      isSelf: true,
      name: info.name,
      avatar: info.avatar,
      color: getColorForUser(self.value.id, 0),
    });
  }

  // Add others
  others.value.slice(0, props.max - (props.showSelf ? 1 : 0)).forEach((user, index) => {
    const info = getUserInfo(user);
    users.push({
      id: user.id,
      isSelf: false,
      name: info.name,
      avatar: info.avatar,
      color: getColorForUser(user.id, index + 1),
    });
  });

  return users;
});

const overflowCount = computed(() => {
  const total = others.value.length + (props.showSelf && self.value ? 1 : 0);
  return Math.max(0, total - props.max);
});

const containerStyle = computed(() => ({
  display: 'flex',
  flexDirection: 'row-reverse' as const,
  alignItems: 'center',
}));

const avatarStyle = (color: string, index: number) => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  borderRadius: '50%',
  backgroundColor: color,
  border: '2px solid white',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'white',
  fontSize: `${props.size * 0.4}px`,
  fontWeight: 'bold',
  marginLeft: index > 0 ? '-8px' : '0',
  position: 'relative' as const,
  zIndex: 10 - index,
  overflow: 'hidden',
});

const overflowStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  borderRadius: '50%',
  backgroundColor: '#9E9E9E',
  border: '2px solid white',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'white',
  fontSize: `${props.size * 0.35}px`,
  fontWeight: 'bold',
  marginLeft: '-8px',
}));
</script>

<template>
  <div :style="containerStyle" class="presence-avatars">
    <div
      v-if="overflowCount > 0"
      :style="overflowStyle"
      :title="`+${overflowCount} more`"
    >
      +{{ overflowCount }}
    </div>

    <div
      v-for="(user, index) in displayedUsers"
      :key="user.id"
      :style="avatarStyle(user.color, index)"
      :title="user.name || 'Anonymous'"
      class="presence-avatar"
    >
      <img
        v-if="user.avatar"
        :src="user.avatar"
        :alt="user.name || 'User avatar'"
        style="width: 100%; height: 100%; object-fit: cover"
      />
      <span v-else>{{ getInitials(user.name) }}</span>
    </div>
  </div>
</template>

<style scoped>
.presence-avatars {
  display: inline-flex;
}

.presence-avatar {
  transition: transform 0.2s ease;
}

.presence-avatar:hover {
  transform: scale(1.1);
  z-index: 20 !important;
}
</style>
