import { Mark, mergeAttributes } from '@tiptap/core';

export interface CommentMarkOptions {
  HTMLAttributes: Record<string, unknown>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    commentMark: {
      /**
       * Set a comment mark on the current selection
       */
      setCommentMark: (threadId: string) => ReturnType;
      /**
       * Remove a comment mark
       */
      unsetCommentMark: (threadId: string) => ReturnType;
      /**
       * Toggle a comment mark
       */
      toggleCommentMark: (threadId: string) => ReturnType;
    };
  }
}

/**
 * Mark extension for comment highlights in the editor
 */
export const CommentMark = Mark.create<CommentMarkOptions>({
  name: 'commentMark',

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  addAttributes() {
    return {
      threadId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-thread-id'),
        renderHTML: (attributes) => {
          if (!attributes.threadId) {
            return {};
          }
          return {
            'data-thread-id': attributes.threadId,
          };
        },
      },
      resolved: {
        default: false,
        parseHTML: (element) => element.getAttribute('data-resolved') === 'true',
        renderHTML: (attributes) => {
          return {
            'data-resolved': attributes.resolved ? 'true' : 'false',
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-thread-id]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: 'presence-comment-mark',
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setCommentMark:
        (threadId: string) =>
        ({ commands }) => {
          return commands.setMark(this.name, { threadId, resolved: false });
        },
      unsetCommentMark:
        (threadId: string) =>
        ({ tr, state }) => {
          const { doc, selection } = state;
          const { from, to } = selection;

          doc.nodesBetween(from, to, (node, pos) => {
            if (node.marks) {
              node.marks.forEach((mark) => {
                if (mark.type.name === this.name && mark.attrs.threadId === threadId) {
                  tr.removeMark(pos, pos + node.nodeSize, mark);
                }
              });
            }
          });

          return true;
        },
      toggleCommentMark:
        (threadId: string) =>
        ({ commands }) => {
          return commands.toggleMark(this.name, { threadId });
        },
    };
  },
});

export default CommentMark;
