<script lang="ts">
  import type { User } from '@presence/core';
  import { useOthers, useSelf } from '../stores';

  export let maxAvatars: number = 5;
  export let showSelf: boolean = false;

  const others = useOthers();
  const self = useSelf();

  function getAvatarColor(userId: string): string {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
      '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
    ];
    let hash = 0;
    for (const char of userId) {
      hash = char.charCodeAt(0) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length] ?? '#9E9E9E';
  }

  function getUserInfo(user: User<Record<string, unknown>>): { name?: string; avatar?: string } {
    const presence = user.presence;
    return {
      name: presence?.name as string | undefined,
      avatar: presence?.avatar as string | undefined,
    };
  }

  function getInitials(name?: string): string {
    if (!name) return '?';
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  $: visibleOthers = $others.slice(0, maxAvatars);
  $: hiddenCount = Math.max(0, $others.length - maxAvatars);
</script>

<div class="avatars-container">
  {#if showSelf && $self}
    {@const info = getUserInfo($self)}
    <div
      class="avatar self"
      style="background-color: {getAvatarColor($self.id)}"
      title="{info.name} (you)"
    >
      {#if info.avatar}
        <img src={info.avatar} alt={info.name} />
      {:else}
        <span class="initials">{getInitials(info.name)}</span>
      {/if}
    </div>
  {/if}

  {#each visibleOthers as user (user.id)}
    {@const info = getUserInfo(user)}
    <div
      class="avatar"
      style="background-color: {getAvatarColor(user.id)}"
      title={info.name}
    >
      {#if info.avatar}
        <img src={info.avatar} alt={info.name} />
      {:else}
        <span class="initials">{getInitials(info.name)}</span>
      {/if}
    </div>
  {/each}

  {#if hiddenCount > 0}
    <div class="avatar overflow">
      <span class="count">+{hiddenCount}</span>
    </div>
  {/if}
</div>

<style>
  .avatars-container {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2px solid white;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    overflow: hidden;
    margin-left: -8px;
  }

  .avatar:first-child {
    margin-left: 0;
  }

  .avatar.self {
    border-color: #4ECDC4;
  }

  .avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .initials {
    color: white;
    font-size: 12px;
    font-weight: 600;
    font-family: system-ui, -apple-system, sans-serif;
  }

  .avatar.overflow {
    background-color: #6c757d;
  }

  .count {
    color: white;
    font-size: 11px;
    font-weight: 600;
    font-family: system-ui, -apple-system, sans-serif;
  }
</style>
