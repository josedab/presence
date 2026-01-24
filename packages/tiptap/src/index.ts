// Hooks
export {
  useCollaborativeEditor,
  useComments,
} from './hooks';

// Components
export {
  CollaborativeEditor,
  CommentsSidebar,
  type CollaborativeEditorProps,
  type CommentsSidebarProps,
} from './components';

// Extensions
export {
  CollaborationPresence,
  CommentMark,
  type CollaborationPresenceOptions,
  type CommentMarkOptions,
} from './extensions';

// Types
export type {
  CollaborativeEditorOptions,
  CollaborationUser,
  UseCollaborativeEditorOptions,
  UseCollaborativeEditorResult,
  CommentThread,
  Comment,
  CommentReaction,
  UseCommentsOptions,
  UseCommentsResult,
} from './types';
