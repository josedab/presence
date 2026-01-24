import { Extension } from '@tiptap/core';
import { yCursorPlugin } from 'y-prosemirror';
import type { Awareness } from 'y-protocols/awareness';
import type { CollaborationUser } from '../types';

export interface CollaborationPresenceOptions {
  /**
   * The Yjs awareness instance
   */
  awareness: Awareness;

  /**
   * Current user info for cursor display
   */
  user: CollaborationUser;

  /**
   * Custom cursor element render function
   */
  render?: (user: CollaborationUser) => HTMLElement;

  /**
   * Custom selection class/style
   */
  selectionRender?: (user: CollaborationUser) => { class?: string; style?: string };
}

/**
 * Default cursor renderer - creates a cursor element with user name label
 */
function defaultCursorRender(user: CollaborationUser): HTMLElement {
  const cursor = document.createElement('span');
  cursor.classList.add('presence-cursor');
  cursor.setAttribute('data-user-id', user.id);

  const caret = document.createElement('span');
  caret.classList.add('presence-cursor-caret');
  caret.style.backgroundColor = user.color;

  const label = document.createElement('span');
  label.classList.add('presence-cursor-label');
  label.style.backgroundColor = user.color;
  label.textContent = user.name;

  cursor.appendChild(caret);
  cursor.appendChild(label);

  return cursor;
}

/**
 * Default selection renderer - returns style with user color
 */
function defaultSelectionRender(user: CollaborationUser): { class?: string; style?: string } {
  return {
    class: 'presence-selection',
    style: `background-color: ${user.color}33;`, // 20% opacity
  };
}

/**
 * Extension that adds collaborative cursor/selection presence to Tiptap
 * Uses y-prosemirror's cursor plugin internally
 */
export const CollaborationPresence = Extension.create<CollaborationPresenceOptions>({
  name: 'collaborationPresence',

  addOptions() {
    return {
      awareness: null as unknown as Awareness,
      user: {
        id: 'anonymous',
        name: 'Anonymous',
        color: '#888888',
      },
      render: defaultCursorRender,
      selectionRender: defaultSelectionRender,
    };
  },

  onCreate() {
    // Set initial awareness state with user info
    const { awareness, user } = this.options;

    if (awareness && user) {
      awareness.setLocalStateField('user', {
        name: user.name,
        color: user.color,
        avatar: user.avatar,
        id: user.id,
      });
    }
  },

  onDestroy() {
    const { awareness } = this.options;
    if (awareness) {
      awareness.setLocalStateField('user', null);
    }
  },

  addProseMirrorPlugins() {
    const { awareness, render, selectionRender } = this.options;

    if (!awareness) {
      console.warn('CollaborationPresence: awareness instance is required');
      return [];
    }

    return [
      yCursorPlugin(
        awareness,
        {
          cursorBuilder: (user: Record<string, unknown>) => {
            const collaborationUser: CollaborationUser = {
              id: (user.id as string) || 'unknown',
              name: (user.name as string) || 'Anonymous',
              color: (user.color as string) || '#888888',
              avatar: user.avatar as string | undefined,
            };
            return (render || defaultCursorRender)(collaborationUser);
          },
          selectionBuilder: (user: Record<string, unknown>) => {
            const collaborationUser: CollaborationUser = {
              id: (user.id as string) || 'unknown',
              name: (user.name as string) || 'Anonymous',
              color: (user.color as string) || '#888888',
              avatar: user.avatar as string | undefined,
            };
            return (selectionRender || defaultSelectionRender)(collaborationUser);
          },
        }
      ),
    ];
  },
});

export default CollaborationPresence;
