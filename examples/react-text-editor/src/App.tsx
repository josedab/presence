import { useState } from 'react';
import { RoomProvider, useOthers, useSelf, ConnectionStatus } from '@presence/react';
import {
  CommentsSidebar,
  useCollaborativeEditor,
  useComments
} from '@presence/tiptap';
import { EditorContent, Editor } from '@tiptap/react';

// Custom presence type
type EditorPresence = {
  name: string;
  color: string;
  avatar?: string;
};

// Generate random user data
function getRandomColor() {
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];
  return colors[Math.floor(Math.random() * colors.length)] ?? '#FF6B6B';
}

function getRandomName() {
  const names = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry'];
  return names[Math.floor(Math.random() * names.length)] ?? 'Anonymous';
}

function CollaboratorAvatars() {
  const others = useOthers<EditorPresence>();
  const self = useSelf<EditorPresence>();

  return (
    <div className="collaborators">
      {self && (
        <div
          className="avatar"
          style={{ backgroundColor: self.presence.color }}
          title={`${self.presence.name} (you)`}
        >
          {self.presence.name.charAt(0).toUpperCase()}
        </div>
      )}
      {others.map((user) => (
        <div
          key={user.id}
          className="avatar"
          style={{ backgroundColor: user.presence.color }}
          title={user.presence.name}
        >
          {user.presence.name.charAt(0).toUpperCase()}
        </div>
      ))}
    </div>
  );
}

// Helper to execute editor commands with runtime safety
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function exec(editor: Editor, command: string, ...args: any[]) {
  const chain = editor.chain().focus() as Record<string, unknown>;
  const fn = chain[command];
  if (typeof fn === 'function') {
    (fn.apply(chain, args) as { run: () => void }).run();
  }
}

function EditorToolbar({ editor }: { editor: Editor | null }) {
  if (!editor) return null;

  return (
    <div className="toolbar">
      <button
        onClick={() => exec(editor, 'toggleBold')}
        className={editor.isActive('bold') ? 'active' : ''}
      >
        B
      </button>
      <button
        onClick={() => exec(editor, 'toggleItalic')}
        className={editor.isActive('italic') ? 'active' : ''}
      >
        I
      </button>
      <button
        onClick={() => exec(editor, 'toggleStrike')}
        className={editor.isActive('strike') ? 'active' : ''}
      >
        S
      </button>
      <span className="divider" />
      <button
        onClick={() => exec(editor, 'toggleHeading', { level: 1 })}
        className={editor.isActive('heading', { level: 1 }) ? 'active' : ''}
      >
        H1
      </button>
      <button
        onClick={() => exec(editor, 'toggleHeading', { level: 2 })}
        className={editor.isActive('heading', { level: 2 }) ? 'active' : ''}
      >
        H2
      </button>
      <button
        onClick={() => exec(editor, 'toggleHeading', { level: 3 })}
        className={editor.isActive('heading', { level: 3 }) ? 'active' : ''}
      >
        H3
      </button>
      <span className="divider" />
      <button
        onClick={() => exec(editor, 'toggleBulletList')}
        className={editor.isActive('bulletList') ? 'active' : ''}
      >
        • List
      </button>
      <button
        onClick={() => exec(editor, 'toggleOrderedList')}
        className={editor.isActive('orderedList') ? 'active' : ''}
      >
        1. List
      </button>
      <button
        onClick={() => exec(editor, 'toggleBlockquote')}
        className={editor.isActive('blockquote') ? 'active' : ''}
      >
        Quote
      </button>
      <span className="divider" />
      <button onClick={() => exec(editor, 'undo')}>
        ↶ Undo
      </button>
      <button onClick={() => exec(editor, 'redo')}>
        ↷ Redo
      </button>
    </div>
  );
}

function EditorComponent() {
  const { editor, isSynced, isLoading } = useCollaborativeEditor({
    fragmentName: 'document',
    placeholder: 'Start typing your collaborative document...',
  });

  const { createThread } = useComments();

  const handleAddComment = () => {
    if (!editor) return;

    const { from, to } = editor.state.selection;
    if (from === to) {
      alert('Please select some text to comment on');
      return;
    }

    const comment = prompt('Enter your comment:');
    if (comment) {
      createThread({ from, to }, comment);
      exec(editor, 'setCommentMark', `thread-${Date.now()}`);
    }
  };

  if (isLoading) {
    return (
      <div className="loading">
        <div className="spinner" />
        <p>Loading editor...</p>
      </div>
    );
  }

  return (
    <div className="editor-container">
      <div className="editor-main">
        <EditorToolbar editor={editor} />
        <div className="editor-actions">
          <button onClick={handleAddComment} className="comment-btn">
            💬 Add Comment
          </button>
          <span className={`sync-status ${isSynced ? 'synced' : 'syncing'}`}>
            {isSynced ? '✓ Synced' : '⟳ Syncing...'}
          </span>
        </div>
        <EditorContent editor={editor} className="editor-content" />
      </div>
      <CommentsSidebar className="comments-panel" />
    </div>
  );
}

function EditorRoom() {
  return (
    <div className="app">
      <header className="header">
        <h1>📝 Collaborative Text Editor</h1>
        <div className="header-right">
          <CollaboratorAvatars />
          <ConnectionStatus />
        </div>
      </header>
      <EditorComponent />
    </div>
  );
}

export default function App() {
  const [userName] = useState(getRandomName);
  const [userColor] = useState(getRandomColor);

  const initialPresence: EditorPresence = {
    name: userName,
    color: userColor,
  };

  return (
    <RoomProvider<EditorPresence>
      roomId="collaborative-doc-demo"
      initialPresence={initialPresence}
    >
      <EditorRoom />
    </RoomProvider>
  );
}
