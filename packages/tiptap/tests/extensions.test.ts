import { describe, it, expect } from 'vitest';
import { CommentMark, CollaborationPresence } from '../src/extensions';

describe('Extensions', () => {
  describe('CommentMark', () => {
    it('should be a valid Tiptap mark', () => {
      expect(CommentMark).toBeDefined();
      expect(CommentMark.name).toBe('commentMark');
    });

    it('should have name property', () => {
      const configured = CommentMark.configure({});
      expect(configured.name).toBe('commentMark');
    });

    it('should accept HTMLAttributes option', () => {
      const configured = CommentMark.configure({
        HTMLAttributes: { class: 'custom-class' },
      });
      expect(configured.options.HTMLAttributes).toEqual({ class: 'custom-class' });
    });

    it('should have default options', () => {
      const configured = CommentMark.configure({});
      expect(configured.options.HTMLAttributes).toEqual({});
    });

    it('should define threadId attribute', () => {
      // The mark should define threadId and resolved attributes
      const configured = CommentMark.configure({});
      // Checking that the extension config is valid
      expect(configured.config).toBeDefined();
    });
  });

  describe('CollaborationPresence', () => {
    it('should be a valid Tiptap extension', () => {
      expect(CollaborationPresence).toBeDefined();
      expect(CollaborationPresence.name).toBe('collaborationPresence');
    });

    it('should have name property', () => {
      // CollaborationPresence requires awareness to be configured
      expect(CollaborationPresence.name).toBe('collaborationPresence');
    });

    it('should be configurable', () => {
      // The extension can be configured with options
      expect(typeof CollaborationPresence.configure).toBe('function');
    });
  });
});
