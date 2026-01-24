import { describe, it, expect } from 'vitest';
import * as TiptapExports from '../src/index';

describe('@presence/tiptap exports', () => {
  describe('Hooks', () => {
    it('should export useCollaborativeEditor', () => {
      expect(TiptapExports.useCollaborativeEditor).toBeDefined();
      expect(typeof TiptapExports.useCollaborativeEditor).toBe('function');
    });

    it('should export useComments', () => {
      expect(TiptapExports.useComments).toBeDefined();
      expect(typeof TiptapExports.useComments).toBe('function');
    });
  });

  describe('Components', () => {
    it('should export CollaborativeEditor', () => {
      expect(TiptapExports.CollaborativeEditor).toBeDefined();
      expect(typeof TiptapExports.CollaborativeEditor).toBe('function');
    });

    it('should export CommentsSidebar', () => {
      expect(TiptapExports.CommentsSidebar).toBeDefined();
      expect(typeof TiptapExports.CommentsSidebar).toBe('function');
    });
  });

  describe('Extensions', () => {
    it('should export CollaborationPresence', () => {
      expect(TiptapExports.CollaborationPresence).toBeDefined();
    });

    it('should export CommentMark', () => {
      expect(TiptapExports.CommentMark).toBeDefined();
    });
  });
});
