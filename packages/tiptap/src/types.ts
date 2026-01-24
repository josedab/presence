import type { Editor, EditorOptions } from '@tiptap/core';
import type { User } from '@presence/core';

export interface CollaborativeEditorOptions {
  /**
   * The name of the Y.XmlFragment to use for the document
   * @default 'default'
   */
  fragmentName?: string;

  /**
   * Enable collaborative cursors
   * @default true
   */
  cursors?: boolean;

  /**
   * Custom cursor render function
   */
  renderCursor?: (user: CollaborationUser) => HTMLElement;

  /**
   * Custom selection render function
   */
  renderSelection?: (user: CollaborationUser) => { class?: string; style?: string };

  /**
   * Cursor update throttle in milliseconds
   * @default 50
   */
  cursorThrottleMs?: number;
}

export interface CollaborationUser {
  id: string;
  name: string;
  color: string;
  avatar?: string;
}

export interface UseCollaborativeEditorOptions extends CollaborativeEditorOptions {
  /**
   * Tiptap extensions to include (StarterKit is included by default)
   */
  extensions?: EditorOptions['extensions'];

  /**
   * Editor content (only used for initial content when document is empty)
   */
  content?: string;

  /**
   * Placeholder text
   */
  placeholder?: string;

  /**
   * Whether the editor is editable
   * @default true
   */
  editable?: boolean;

  /**
   * Called when the editor is created
   */
  onCreate?: (props: { editor: Editor }) => void;

  /**
   * Called when the editor content changes
   */
  onUpdate?: (props: { editor: Editor }) => void;

  /**
   * Called when the selection changes
   */
  onSelectionUpdate?: (props: { editor: Editor }) => void;

  /**
   * Called when the editor loses focus
   */
  onBlur?: (props: { editor: Editor }) => void;

  /**
   * Called when the editor gains focus
   */
  onFocus?: (props: { editor: Editor }) => void;
}

export interface UseCollaborativeEditorResult {
  /**
   * The Tiptap editor instance
   */
  editor: Editor | null;

  /**
   * Whether the editor is synced with the server
   */
  isSynced: boolean;

  /**
   * Whether the editor is loading initial state
   */
  isLoading: boolean;

  /**
   * List of other users currently editing
   */
  collaborators: CollaborationUser[];

  /**
   * Current user's info
   */
  currentUser: CollaborationUser | null;
}

export interface CommentThread {
  id: string;
  createdAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
  comments: Comment[];
  selection?: {
    from: number;
    to: number;
    text: string;
  };
}

export interface Comment {
  id: string;
  threadId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  createdAt: Date;
  editedAt?: Date;
  reactions?: CommentReaction[];
  mentions?: string[];
}

export interface CommentReaction {
  emoji: string;
  userIds: string[];
}

export interface UseCommentsOptions {
  /**
   * Enable inline comment markers in the editor
   * @default true
   */
  showMarkers?: boolean;

  /**
   * Custom marker render
   */
  renderMarker?: (thread: CommentThread) => HTMLElement;
}

export interface UseCommentsResult {
  /**
   * All comment threads
   */
  threads: CommentThread[];

  /**
   * Active (selected) thread
   */
  activeThread: CommentThread | null;

  /**
   * Create a new comment thread
   */
  createThread: (selection: { from: number; to: number }, comment: string) => CommentThread;

  /**
   * Add a comment to an existing thread
   */
  addComment: (threadId: string, content: string) => Comment;

  /**
   * Edit a comment
   */
  editComment: (threadId: string, commentId: string, content: string) => void;

  /**
   * Delete a comment
   */
  deleteComment: (threadId: string, commentId: string) => void;

  /**
   * Resolve a thread
   */
  resolveThread: (threadId: string) => void;

  /**
   * Unresolve a thread
   */
  unresolveThread: (threadId: string) => void;

  /**
   * Delete an entire thread
   */
  deleteThread: (threadId: string) => void;

  /**
   * Set the active thread
   */
  setActiveThread: (threadId: string | null) => void;

  /**
   * Add a reaction to a comment
   */
  addReaction: (threadId: string, commentId: string, emoji: string) => void;

  /**
   * Remove a reaction from a comment
   */
  removeReaction: (threadId: string, commentId: string, emoji: string) => void;
}

export type PresenceUser = User<{
  name: string;
  color: string;
  avatar?: string;
}>;
