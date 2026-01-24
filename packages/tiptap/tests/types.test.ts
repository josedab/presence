import { describe, it, expect } from 'vitest';
import type {
  CollaborativeEditorOptions,
  CollaborationUser,
  UseCollaborativeEditorOptions,
  UseCollaborativeEditorResult,
  CommentThread,
  Comment,
  CommentReaction,
  UseCommentsOptions,
  UseCommentsResult,
} from '../src/types';

describe('Types', () => {
  describe('CollaborationUser', () => {
    it('should accept valid user objects', () => {
      const user: CollaborationUser = {
        id: 'user-1',
        name: 'Test User',
        color: '#FF0000',
      };
      expect(user.id).toBe('user-1');
      expect(user.name).toBe('Test User');
      expect(user.color).toBe('#FF0000');
    });

    it('should accept optional avatar', () => {
      const user: CollaborationUser = {
        id: 'user-1',
        name: 'Test User',
        color: '#FF0000',
        avatar: 'https://example.com/avatar.png',
      };
      expect(user.avatar).toBe('https://example.com/avatar.png');
    });
  });

  describe('CollaborativeEditorOptions', () => {
    it('should accept valid options', () => {
      const options: CollaborativeEditorOptions = {
        fragmentName: 'content',
        cursors: true,
        cursorThrottleMs: 50,
      };
      expect(options.fragmentName).toBe('content');
      expect(options.cursors).toBe(true);
      expect(options.cursorThrottleMs).toBe(50);
    });

    it('should work with minimal options', () => {
      const options: CollaborativeEditorOptions = {};
      expect(options).toBeDefined();
    });
  });

  describe('CommentThread', () => {
    it('should accept valid thread objects', () => {
      const thread: CommentThread = {
        id: 'thread-1',
        createdAt: new Date(),
        comments: [],
      };
      expect(thread.id).toBe('thread-1');
      expect(thread.comments).toEqual([]);
    });

    it('should accept resolved thread', () => {
      const thread: CommentThread = {
        id: 'thread-1',
        createdAt: new Date(),
        resolvedAt: new Date(),
        resolvedBy: 'user-1',
        comments: [],
        selection: {
          from: 0,
          to: 10,
          text: 'selected text',
        },
      };
      expect(thread.resolvedAt).toBeDefined();
      expect(thread.resolvedBy).toBe('user-1');
      expect(thread.selection?.text).toBe('selected text');
    });
  });

  describe('Comment', () => {
    it('should accept valid comment objects', () => {
      const comment: Comment = {
        id: 'comment-1',
        threadId: 'thread-1',
        userId: 'user-1',
        userName: 'Test User',
        content: 'This is a comment',
        createdAt: new Date(),
      };
      expect(comment.id).toBe('comment-1');
      expect(comment.content).toBe('This is a comment');
    });

    it('should accept comment with reactions and mentions', () => {
      const comment: Comment = {
        id: 'comment-1',
        threadId: 'thread-1',
        userId: 'user-1',
        userName: 'Test User',
        content: '@user2 check this out',
        createdAt: new Date(),
        editedAt: new Date(),
        reactions: [{ emoji: '👍', userIds: ['user-2'] }],
        mentions: ['user-2'],
      };
      expect(comment.reactions?.length).toBe(1);
      expect(comment.mentions?.length).toBe(1);
    });
  });

  describe('CommentReaction', () => {
    it('should accept valid reaction objects', () => {
      const reaction: CommentReaction = {
        emoji: '👍',
        userIds: ['user-1', 'user-2'],
      };
      expect(reaction.emoji).toBe('👍');
      expect(reaction.userIds).toHaveLength(2);
    });
  });

  describe('UseCommentsOptions', () => {
    it('should accept valid options', () => {
      const options: UseCommentsOptions = {
        showMarkers: true,
      };
      expect(options.showMarkers).toBe(true);
    });

    it('should work with empty options', () => {
      const options: UseCommentsOptions = {};
      expect(options).toBeDefined();
    });
  });

  describe('UseCollaborativeEditorOptions', () => {
    it('should extend CollaborativeEditorOptions', () => {
      const options: UseCollaborativeEditorOptions = {
        fragmentName: 'content',
        cursors: true,
        content: '<p>Initial content</p>',
        placeholder: 'Start typing...',
        editable: true,
      };
      expect(options.fragmentName).toBe('content');
      expect(options.content).toBe('<p>Initial content</p>');
      expect(options.placeholder).toBe('Start typing...');
    });
  });
});
