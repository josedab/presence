import { useEffect, useState, useMemo, useRef } from 'react';
import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import { useRoomContext, useDocument, useSelf, useOthers } from '@presence/react';
import { undo, redo } from 'y-prosemirror';

// CollaborationPresence is exported for advanced use cases with direct awareness access
// import { CollaborationPresence } from '../extensions/collaboration-presence';
import { CommentMark } from '../extensions/comment-mark';
import type {
  UseCollaborativeEditorOptions,
  UseCollaborativeEditorResult,
  CollaborationUser,
} from '../types';

const DEFAULT_COLORS = [
  '#F44336', '#E91E63', '#9C27B0', '#673AB7',
  '#3F51B5', '#2196F3', '#03A9F4', '#00BCD4',
  '#009688', '#4CAF50', '#8BC34A', '#CDDC39',
  '#FFC107', '#FF9800', '#FF5722', '#795548',
];

function getColorFromId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash) + id.charCodeAt(i);
    hash = hash & hash;
  }
  const colorIndex = Math.abs(hash) % DEFAULT_COLORS.length;
  return DEFAULT_COLORS[colorIndex] ?? '#2196F3';
}

/**
 * Hook for creating a collaborative Tiptap editor with Presence
 *
 * @example
 * ```tsx
 * function Editor() {
 *   const { editor, isSynced, collaborators } = useCollaborativeEditor({
 *     fragmentName: 'content',
 *     placeholder: 'Start typing...',
 *   });
 *
 *   if (!editor) return null;
 *
 *   return <EditorContent editor={editor} />;
 * }
 * ```
 */
export function useCollaborativeEditor(
  options: UseCollaborativeEditorOptions = {}
): UseCollaborativeEditorResult {
  const {
    fragmentName = 'default',
    cursors = true,
    renderCursor,
    renderSelection,
    extensions: userExtensions = [],
    content,
    placeholder,
    editable = true,
    onCreate,
    onUpdate,
    onSelectionUpdate,
    onBlur,
    onFocus,
  } = options;

  const { room } = useRoomContext();
  const document = useDocument();
  const self = useSelf();
  const others = useOthers();

  const [isSynced, setIsSynced] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const awarenessRef = useRef<unknown>(null);

  // Get the Y.XmlFragment for the editor
  const fragment = useMemo(() => {
    if (!document) return null;
    return document.ydoc.getXmlFragment(fragmentName);
  }, [document, fragmentName]);

  // Note: Awareness is handled internally by the Presence system
  // Cursor collaboration uses the built-in cursors system
  void awarenessRef; // Suppress unused warning - reserved for future use
  void cursors; // Suppress unused warning - handled by Presence
  void renderCursor; // Suppress unused warning - handled by Presence
  void renderSelection; // Suppress unused warning - handled by Presence

  // Current user info
  const currentUser: CollaborationUser | null = useMemo(() => {
    if (!self) return null;
    const presence = self.presence as { name?: string; color?: string; avatar?: string } | undefined;
    return {
      id: self.connectionId,
      name: presence?.name || 'Anonymous',
      color: presence?.color || getColorFromId(self.connectionId),
      avatar: presence?.avatar,
    };
  }, [self]);

  // Other collaborators
  const collaborators: CollaborationUser[] = useMemo(() => {
    return others.map((user) => {
      const presence = user.presence as { name?: string; color?: string; avatar?: string } | undefined;
      return {
        id: user.connectionId,
        name: presence?.name || 'Anonymous',
        color: presence?.color || getColorFromId(user.connectionId),
        avatar: presence?.avatar,
      };
    });
  }, [others]);

  // Build extensions list
  const allExtensions = useMemo(() => {
    const exts = [
      StarterKit.configure({
        history: false, // Disable built-in history, use Yjs undo manager
      }),
      CommentMark,
      ...userExtensions,
    ];

    // Add collaboration extension if we have a fragment
    if (fragment) {
      exts.push(
        Collaboration.configure({
          fragment,
        })
      );
    }

    // Note: Cursor presence is handled by the Presence system's built-in cursor tracking
    // The CollaborationPresence extension is available for advanced use cases where
    // direct awareness access is needed

    return exts;
  }, [fragment, currentUser, userExtensions]);

  // Create the editor
  const editor = useEditor(
    {
      extensions: allExtensions,
      content: fragment ? undefined : content, // Only use content if no fragment
      editable,
      editorProps: {
        attributes: {
          class: 'presence-editor',
          ...(placeholder ? { 'data-placeholder': placeholder } : {}),
        },
      },
      onCreate: ({ editor }) => {
        setIsLoading(false);
        onCreate?.({ editor });
      },
      onUpdate: ({ editor }) => {
        onUpdate?.({ editor });
      },
      onSelectionUpdate: ({ editor }) => {
        onSelectionUpdate?.({ editor });
      },
      onBlur: ({ editor }) => {
        onBlur?.({ editor });
      },
      onFocus: ({ editor }) => {
        onFocus?.({ editor });
      },
    },
    [allExtensions]
  );

  // Track sync state
  useEffect(() => {
    if (!room) return;

    const handleStatusChange = (status: string) => {
      setIsSynced(status === 'connected');
    };

    const unsubscribe = room.subscribe('status', handleStatusChange);
    return () => {
      unsubscribe();
    };
  }, [room]);

  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    if (!editor) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo(editor.state);
        } else {
          undo(editor.state);
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'y') {
        e.preventDefault();
        redo(editor.state);
      }
    };

    // Attach keyboard handler for undo/redo shortcuts
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [editor, document]);

  return {
    editor,
    isSynced,
    isLoading,
    collaborators,
    currentUser,
  };
}

export default useCollaborativeEditor;
