import React, { useState, useCallback } from 'react';
import { useComments } from '../hooks/use-comments';
import type { CommentThread, Comment } from '../types';

export interface CommentsSidebarProps {
  /**
   * Additional class name
   */
  className?: string;

  /**
   * Show resolved threads
   * @default false
   */
  showResolved?: boolean;

  /**
   * Custom thread renderer
   */
  renderThread?: (thread: CommentThread, actions: ThreadActions) => React.ReactNode;

  /**
   * Custom comment renderer
   */
  renderComment?: (comment: Comment, thread: CommentThread, actions: CommentActions) => React.ReactNode;

  /**
   * Called when a thread is clicked
   */
  onThreadClick?: (thread: CommentThread) => void;
}

interface ThreadActions {
  resolve: () => void;
  unresolve: () => void;
  delete: () => void;
  addComment: (content: string) => void;
}

interface CommentActions {
  edit: (content: string) => void;
  delete: () => void;
  addReaction: (emoji: string) => void;
  removeReaction: (emoji: string) => void;
}

/**
 * Sidebar component for displaying and managing comment threads
 *
 * @example
 * ```tsx
 * <div style={{ display: 'flex' }}>
 *   <CollaborativeEditor style={{ flex: 1 }} />
 *   <CommentsSidebar style={{ width: 300 }} />
 * </div>
 * ```
 */
export function CommentsSidebar({
  className,
  showResolved = false,
  renderThread,
  renderComment,
  onThreadClick,
}: CommentsSidebarProps): React.ReactElement {
  const {
    threads,
    activeThread,
    addComment,
    editComment,
    deleteComment,
    resolveThread,
    unresolveThread,
    deleteThread,
    setActiveThread,
    addReaction,
    removeReaction,
  } = useComments();

  const [replyContent, setReplyContent] = useState<Record<string, string>>({});

  const filteredThreads = showResolved ? threads : threads.filter((t) => !t.resolvedAt);

  const handleReplySubmit = useCallback(
    (threadId: string) => {
      const content = replyContent[threadId];
      if (!content?.trim()) return;

      addComment(threadId, content.trim());
      setReplyContent((prev) => ({ ...prev, [threadId]: '' }));
    },
    [addComment, replyContent]
  );

  const getThreadActions = useCallback(
    (thread: CommentThread): ThreadActions => ({
      resolve: () => resolveThread(thread.id),
      unresolve: () => unresolveThread(thread.id),
      delete: () => deleteThread(thread.id),
      addComment: (content: string) => addComment(thread.id, content),
    }),
    [resolveThread, unresolveThread, deleteThread, addComment]
  );

  const getCommentActions = useCallback(
    (comment: Comment, thread: CommentThread): CommentActions => ({
      edit: (content: string) => editComment(thread.id, comment.id, content),
      delete: () => deleteComment(thread.id, comment.id),
      addReaction: (emoji: string) => addReaction(thread.id, comment.id, emoji),
      removeReaction: (emoji: string) => removeReaction(thread.id, comment.id, emoji),
    }),
    [editComment, deleteComment, addReaction, removeReaction]
  );

  const handleThreadClick = useCallback(
    (thread: CommentThread) => {
      setActiveThread(thread.id);
      onThreadClick?.(thread);
    },
    [setActiveThread, onThreadClick]
  );

  return (
    <div className={`presence-comments-sidebar ${className || ''}`}>
      <div className="presence-comments-header">
        <h3>Comments</h3>
        <span className="presence-comments-count">
          {filteredThreads.length} thread{filteredThreads.length !== 1 ? 's' : ''}
        </span>
      </div>

      {filteredThreads.length === 0 ? (
        <div className="presence-comments-empty">
          <p>No comments yet</p>
          <p className="presence-comments-empty-hint">
            Select text in the editor to add a comment
          </p>
        </div>
      ) : (
        <div className="presence-comments-list">
          {filteredThreads.map((thread) => (
            <div
              key={thread.id}
              className={`presence-comment-thread ${
                activeThread?.id === thread.id ? 'active' : ''
              } ${thread.resolvedAt ? 'resolved' : ''}`}
              onClick={() => handleThreadClick(thread)}
            >
              {renderThread ? (
                renderThread(thread, getThreadActions(thread))
              ) : (
                <>
                  {/* Thread header */}
                  <div className="presence-thread-header">
                    {thread.selection?.text && (
                      <div className="presence-thread-selection">
                        "{thread.selection.text.substring(0, 50)}
                        {thread.selection.text.length > 50 ? '...' : ''}"
                      </div>
                    )}
                    <div className="presence-thread-actions">
                      {thread.resolvedAt ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            unresolveThread(thread.id);
                          }}
                          className="presence-thread-action"
                          title="Reopen"
                        >
                          ↩
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            resolveThread(thread.id);
                          }}
                          className="presence-thread-action"
                          title="Resolve"
                        >
                          ✓
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteThread(thread.id);
                        }}
                        className="presence-thread-action presence-thread-action-danger"
                        title="Delete thread"
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  {/* Comments */}
                  <div className="presence-thread-comments">
                    {thread.comments.map((comment) =>
                      renderComment ? (
                        renderComment(comment, thread, getCommentActions(comment, thread))
                      ) : (
                        <div key={comment.id} className="presence-comment">
                          <div className="presence-comment-header">
                            <div className="presence-comment-avatar">
                              {comment.userAvatar ? (
                                <img src={comment.userAvatar} alt={comment.userName} />
                              ) : (
                                <span>{comment.userName.charAt(0).toUpperCase()}</span>
                              )}
                            </div>
                            <div className="presence-comment-meta">
                              <span className="presence-comment-author">{comment.userName}</span>
                              <span className="presence-comment-time">
                                {formatTime(comment.createdAt)}
                                {comment.editedAt && ' (edited)'}
                              </span>
                            </div>
                          </div>
                          <div className="presence-comment-content">{comment.content}</div>
                          {comment.reactions && comment.reactions.length > 0 && (
                            <div className="presence-comment-reactions">
                              {comment.reactions.map((reaction) => (
                                <span
                                  key={reaction.emoji}
                                  className="presence-comment-reaction"
                                  title={reaction.userIds.join(', ')}
                                >
                                  {reaction.emoji} {reaction.userIds.length}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    )}
                  </div>

                  {/* Reply input */}
                  {!thread.resolvedAt && (
                    <div className="presence-thread-reply">
                      <input
                        type="text"
                        placeholder="Reply..."
                        value={replyContent[thread.id] || ''}
                        onChange={(e) =>
                          setReplyContent((prev) => ({
                            ...prev,
                            [thread.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleReplySubmit(thread.id);
                          }
                        }}
                        onClick={(e) => e.stopPropagation()}
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReplySubmit(thread.id);
                        }}
                        disabled={!replyContent[thread.id]?.trim()}
                      >
                        Send
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function formatTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString();
}

export default CommentsSidebar;
