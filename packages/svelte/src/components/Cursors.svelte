<script lang="ts">
  import type { Cursor } from '@presence/core';
  import { useCursors, type CursorsOptions } from '../stores';

  export let options: CursorsOptions = { interpolate: true };
  export let showNames: boolean = true;

  const cursors = useCursors(options);

  function getCursorColor(userId: string): string {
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

  function getUserName(cursor: Cursor<Record<string, unknown>>): string | undefined {
    const presence = cursor.user?.presence as Record<string, unknown> | undefined;
    return presence?.name as string | undefined;
  }
</script>

<div class="cursors-container">
  {#each [...$cursors] as [userId, cursor] (userId)}
    {#if !cursor.user?.isSelf}
      <div
        class="cursor"
        style="
          transform: translate({cursor.x}px, {cursor.y}px);
          --cursor-color: {getCursorColor(userId)};
        "
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M5.5 3.21V20.79C5.5 21.48 6.38 21.82 6.88 21.32L10.79 17.41L14.97 22.31C15.38 22.79 16.11 22.73 16.45 22.17L18.5 18.5L22.17 16.45C22.73 16.11 22.79 15.38 22.31 14.97L17.41 10.79L21.32 6.88C21.82 6.38 21.48 5.5 20.79 5.5H3.21C2.52 5.5 2.18 6.38 2.68 6.88L5.5 9.71V3.21Z"
            fill="var(--cursor-color)"
            stroke="white"
            stroke-width="1.5"
          />
        </svg>

        {#if showNames && getUserName(cursor)}
          <span class="cursor-name" style="background-color: {getCursorColor(userId)}">
            {getUserName(cursor)}
          </span>
        {/if}
      </div>
    {/if}
  {/each}
</div>

<style>
  .cursors-container {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 9999;
  }

  .cursor {
    position: absolute;
    top: 0;
    left: 0;
    pointer-events: none;
    will-change: transform;
  }

  .cursor-name {
    position: absolute;
    top: 20px;
    left: 10px;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 12px;
    color: white;
    white-space: nowrap;
    font-family: system-ui, -apple-system, sans-serif;
  }
</style>
