import { useCallback, useMemo, useState, useEffect } from 'react';
import { useDocument, useSelf, useRoomContext } from '@presence/react';
import { generateId } from '@presence/core';
import * as Y from 'yjs';
import type {
  UseCommentsOptions,
  UseCommentsResult,
  CommentThread,
  Comment,
} from '../types';

const COMMENTS_KEY = 'presence:comments';

/**
 * Hook for managing collaborative comments on documents
 *
 * @example
 * ```tsx
 * function CommentsPanel() {
 *   const { threads, createThread, addComment, resolveThread } = useComments();
 *
 *   return (
 *     <div>
 *       {threads.map(thread => (
 *         <ThreadView
 *           key={thread.id}
 *           thread={thread}
 *           onResolve={() => resolveThread(thread.id)}
 *           onAddComment={(content) => addComment(thread.id, content)}
 *         />
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 */
export function useComments(_options: UseCommentsOptions = {}): UseCommentsResult {
  const document = useDocument();
  const self = useSelf();
  useRoomContext(); // Ensure room context is available

  const [threads, setThreads] = useState<CommentThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);

  // Get the Y.Map for storing comments
  const commentsMap = useMemo(() => {
    if (!document) return null;
    return document.ydoc.getMap<Y.Map<unknown>>(COMMENTS_KEY);
  }, [document]);

  // Get current user info for comments
  const currentUser = useMemo(() => {
    if (!self) return null;
    const presence = self.presence as { name?: string; avatar?: string } | undefined;
    return {
      id: self.connectionId,
      name: presence?.name || 'Anonymous',
      avatar: presence?.avatar,
    };
  }, [self]);

  // Sync threads from Yjs map
  const syncThreadsFromMap = useCallback(() => {
    if (!commentsMap) return;

    const newThreads: CommentThread[] = [];

    commentsMap.forEach((threadMap: Y.Map<unknown>, threadId: string) => {
      const thread: CommentThread = {
        id: threadId,
        createdAt: new Date(threadMap.get('createdAt') as string),
        resolvedAt: threadMap.get('resolvedAt')
          ? new Date(threadMap.get('resolvedAt') as string)
          : undefined,
        resolvedBy: threadMap.get('resolvedBy') as string | undefined,
        comments: [],
        selection: threadMap.get('selection') as CommentThread['selection'] | undefined,
      };

      const commentsArray = threadMap.get('comments') as Y.Array<Y.Map<unknown>> | undefined;
      if (commentsArray) {
        commentsArray.forEach((commentMap: Y.Map<unknown>) => {
          const comment: Comment = {
            id: commentMap.get('id') as string,
            threadId,
            userId: commentMap.get('userId') as string,
            userName: commentMap.get('userName') as string,
            userAvatar: commentMap.get('userAvatar') as string | undefined,
            content: commentMap.get('content') as string,
            createdAt: new Date(commentMap.get('createdAt') as string),
            editedAt: commentMap.get('editedAt')
              ? new Date(commentMap.get('editedAt') as string)
              : undefined,
            reactions: commentMap.get('reactions') as Comment['reactions'],
            mentions: commentMap.get('mentions') as string[],
          };
          thread.comments.push(comment);
        });
      }

      newThreads.push(thread);
    });

    // Sort by creation date
    newThreads.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    setThreads(newThreads);
  }, [commentsMap]);

  // Subscribe to changes in the comments map
  useEffect(() => {
    if (!commentsMap) return;

    syncThreadsFromMap();

    const observer = () => {
      syncThreadsFromMap();
    };

    commentsMap.observeDeep(observer);

    return () => {
      commentsMap.unobserveDeep(observer);
    };
  }, [commentsMap, syncThreadsFromMap]);

  // Create a new comment thread
  const createThread = useCallback(
    (selection: { from: number; to: number }, commentContent: string): CommentThread => {
      if (!commentsMap || !currentUser || !document) {
        throw new Error('Cannot create thread: not connected');
      }

      const threadId = generateId();
      const commentId = generateId();
      const now = new Date().toISOString();

      // Get selected text
      let selectedText = '';
      try {
        // Note: Getting text from selection would require editor state
        // For now, we store the positions
        void document.ydoc;
      } catch {
        // Ignore
      }

      document.transact(() => {
        const threadMap = new Y.Map<unknown>();
        threadMap.set('createdAt', now);
        threadMap.set('selection', {
          from: selection.from,
          to: selection.to,
          text: selectedText,
        });

        const commentsArray = new Y.Array<Y.Map<unknown>>();
        const commentMap = new Y.Map<unknown>();
        commentMap.set('id', commentId);
        commentMap.set('userId', currentUser.id);
        commentMap.set('userName', currentUser.name);
        commentMap.set('userAvatar', currentUser.avatar);
        commentMap.set('content', commentContent);
        commentMap.set('createdAt', now);
        commentMap.set('reactions', []);
        commentMap.set('mentions', []);

        commentsArray.push([commentMap]);
        threadMap.set('comments', commentsArray);

        commentsMap.set(threadId, threadMap);
      });

      const newThread: CommentThread = {
        id: threadId,
        createdAt: new Date(now),
        comments: [
          {
            id: commentId,
            threadId,
            userId: currentUser.id,
            userName: currentUser.name,
            userAvatar: currentUser.avatar,
            content: commentContent,
            createdAt: new Date(now),
            reactions: [],
            mentions: [],
          },
        ],
        selection: {
          from: selection.from,
          to: selection.to,
          text: selectedText,
        },
      };

      return newThread;
    },
    [commentsMap, currentUser, document]
  );

  // Add a comment to a thread
  const addComment = useCallback(
    (threadId: string, content: string): Comment => {
      if (!commentsMap || !currentUser || !document) {
        throw new Error('Cannot add comment: not connected');
      }

      const threadMap = commentsMap.get(threadId);
      if (!threadMap) {
        throw new Error(`Thread ${threadId} not found`);
      }

      const commentId = generateId();
      const now = new Date().toISOString();

      document.transact(() => {
        const commentsArray = threadMap.get('comments') as Y.Array<Y.Map<unknown>>;
        if (!commentsArray) {
          throw new Error('Thread has no comments array');
        }

        const commentMap = new Y.Map<unknown>();
        commentMap.set('id', commentId);
        commentMap.set('userId', currentUser.id);
        commentMap.set('userName', currentUser.name);
        commentMap.set('userAvatar', currentUser.avatar);
        commentMap.set('content', content);
        commentMap.set('createdAt', now);
        commentMap.set('reactions', []);
        commentMap.set('mentions', []);

        commentsArray.push([commentMap]);
      });

      return {
        id: commentId,
        threadId,
        userId: currentUser.id,
        userName: currentUser.name,
        userAvatar: currentUser.avatar,
        content,
        createdAt: new Date(now),
        reactions: [],
        mentions: [],
      };
    },
    [commentsMap, currentUser, document]
  );

  // Edit a comment
  const editComment = useCallback(
    (threadId: string, commentId: string, content: string) => {
      if (!commentsMap || !currentUser || !document) {
        throw new Error('Cannot edit comment: not connected');
      }

      const threadMap = commentsMap.get(threadId);
      if (!threadMap) {
        throw new Error(`Thread ${threadId} not found`);
      }

      document.transact(() => {
        const commentsArray = threadMap.get('comments') as Y.Array<Y.Map<unknown>>;
        if (!commentsArray) return;

        for (let i = 0; i < commentsArray.length; i++) {
          const commentMap = commentsArray.get(i);
          if (commentMap.get('id') === commentId) {
            // Verify ownership
            if (commentMap.get('userId') !== currentUser.id) {
              throw new Error('Cannot edit another user\'s comment');
            }
            commentMap.set('content', content);
            commentMap.set('editedAt', new Date().toISOString());
            break;
          }
        }
      });
    },
    [commentsMap, currentUser, document]
  );

  // Delete a comment
  const deleteComment = useCallback(
    (threadId: string, commentId: string) => {
      if (!commentsMap || !currentUser || !document) {
        throw new Error('Cannot delete comment: not connected');
      }

      const threadMap = commentsMap.get(threadId);
      if (!threadMap) {
        throw new Error(`Thread ${threadId} not found`);
      }

      document.transact(() => {
        const commentsArray = threadMap.get('comments') as Y.Array<Y.Map<unknown>>;
        if (!commentsArray) return;

        for (let i = 0; i < commentsArray.length; i++) {
          const commentMap = commentsArray.get(i);
          if (commentMap.get('id') === commentId) {
            // Verify ownership
            if (commentMap.get('userId') !== currentUser.id) {
              throw new Error('Cannot delete another user\'s comment');
            }
            commentsArray.delete(i, 1);

            // If this was the last comment, delete the thread
            if (commentsArray.length === 0) {
              commentsMap.delete(threadId);
            }
            break;
          }
        }
      });
    },
    [commentsMap, currentUser, document]
  );

  // Resolve a thread
  const resolveThread = useCallback(
    (threadId: string) => {
      if (!commentsMap || !currentUser || !document) {
        throw new Error('Cannot resolve thread: not connected');
      }

      const threadMap = commentsMap.get(threadId);
      if (!threadMap) {
        throw new Error(`Thread ${threadId} not found`);
      }

      document.transact(() => {
        threadMap.set('resolvedAt', new Date().toISOString());
        threadMap.set('resolvedBy', currentUser.id);
      });
    },
    [commentsMap, currentUser, document]
  );

  // Unresolve a thread
  const unresolveThread = useCallback(
    (threadId: string) => {
      if (!commentsMap || !document) {
        throw new Error('Cannot unresolve thread: not connected');
      }

      const threadMap = commentsMap.get(threadId);
      if (!threadMap) {
        throw new Error(`Thread ${threadId} not found`);
      }

      document.transact(() => {
        threadMap.delete('resolvedAt');
        threadMap.delete('resolvedBy');
      });
    },
    [commentsMap, document]
  );

  // Delete an entire thread
  const deleteThread = useCallback(
    (threadId: string) => {
      if (!commentsMap || !document) {
        throw new Error('Cannot delete thread: not connected');
      }

      document.transact(() => {
        commentsMap.delete(threadId);
      });
    },
    [commentsMap, document]
  );

  // Set active thread
  const setActiveThread = useCallback((threadId: string | null) => {
    setActiveThreadId(threadId);
  }, []);

  // Add reaction
  const addReaction = useCallback(
    (threadId: string, commentId: string, emoji: string) => {
      if (!commentsMap || !currentUser || !document) {
        throw new Error('Cannot add reaction: not connected');
      }

      const threadMap = commentsMap.get(threadId);
      if (!threadMap) return;

      document.transact(() => {
        const commentsArray = threadMap.get('comments') as Y.Array<Y.Map<unknown>>;
        if (!commentsArray) return;

        for (let i = 0; i < commentsArray.length; i++) {
          const commentMap = commentsArray.get(i);
          if (commentMap.get('id') === commentId) {
            const reactions = (commentMap.get('reactions') as Comment['reactions']) || [];
            const existingReaction = reactions.find((r) => r.emoji === emoji);

            if (existingReaction) {
              if (!existingReaction.userIds.includes(currentUser.id)) {
                existingReaction.userIds.push(currentUser.id);
              }
            } else {
              reactions.push({ emoji, userIds: [currentUser.id] });
            }

            commentMap.set('reactions', reactions);
            break;
          }
        }
      });
    },
    [commentsMap, currentUser, document]
  );

  // Remove reaction
  const removeReaction = useCallback(
    (threadId: string, commentId: string, emoji: string) => {
      if (!commentsMap || !currentUser || !document) {
        throw new Error('Cannot remove reaction: not connected');
      }

      const threadMap = commentsMap.get(threadId);
      if (!threadMap) return;

      document.transact(() => {
        const commentsArray = threadMap.get('comments') as Y.Array<Y.Map<unknown>>;
        if (!commentsArray) return;

        for (let i = 0; i < commentsArray.length; i++) {
          const commentMap = commentsArray.get(i);
          if (commentMap.get('id') === commentId) {
            const reactions = (commentMap.get('reactions') as Comment['reactions']) || [];
            const reactionIndex = reactions.findIndex((r) => r.emoji === emoji);

            if (reactionIndex !== -1) {
              const reaction = reactions[reactionIndex];
              if (reaction) {
                reaction.userIds = reaction.userIds.filter((id) => id !== currentUser.id);

                if (reaction.userIds.length === 0) {
                  reactions.splice(reactionIndex, 1);
                }
              }
            }

            commentMap.set('reactions', reactions);
            break;
          }
        }
      });
    },
    [commentsMap, currentUser, document]
  );

  // Active thread object
  const activeThread = useMemo(() => {
    if (!activeThreadId) return null;
    return threads.find((t) => t.id === activeThreadId) || null;
  }, [threads, activeThreadId]);

  return {
    threads,
    activeThread,
    createThread,
    addComment,
    editComment,
    deleteComment,
    resolveThread,
    unresolveThread,
    deleteThread,
    setActiveThread,
    addReaction,
    removeReaction,
  };
}

export default useComments;
