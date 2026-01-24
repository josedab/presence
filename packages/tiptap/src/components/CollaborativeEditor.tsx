import React, { useMemo } from 'react';
import { EditorContent } from '@tiptap/react';
import { useCollaborativeEditor } from '../hooks/use-collaborative-editor';
import type { UseCollaborativeEditorOptions, CollaborationUser } from '../types';

export interface CollaborativeEditorProps extends UseCollaborativeEditorOptions {
  /**
   * Additional class name for the editor container
   */
  className?: string;

  /**
   * Additional styles for the editor container
   */
  style?: React.CSSProperties;

  /**
   * Render loading state
   */
  renderLoading?: () => React.ReactNode;

  /**
   * Render collaborator avatars
   */
  renderCollaborators?: (collaborators: CollaborationUser[]) => React.ReactNode;

  /**
   * Show collaborator count badge
   * @default true
   */
  showCollaboratorCount?: boolean;
}

/**
 * Pre-built collaborative rich text editor component
 *
 * @example
 * ```tsx
 * <PresenceProvider serverUrl="wss://..." apiKey="...">
 *   <RoomProvider roomId="doc-1" initialPresence={{ name: 'Alice', color: '#ff0000' }}>
 *     <CollaborativeEditor
 *       placeholder="Start typing..."
 *       onUpdate={({ editor }) => console.log(editor.getJSON())}
 *     />
 *   </RoomProvider>
 * </PresenceProvider>
 * ```
 */
export function CollaborativeEditor({
  className,
  style,
  renderLoading,
  renderCollaborators,
  showCollaboratorCount = true,
  ...editorOptions
}: CollaborativeEditorProps): React.ReactElement {
  const { editor, isSynced, isLoading, collaborators } = useCollaborativeEditor(editorOptions);

  const containerStyle: React.CSSProperties = useMemo(
    () => ({
      position: 'relative',
      ...style,
    }),
    [style]
  );

  if (isLoading) {
    if (renderLoading) {
      return <>{renderLoading()}</>;
    }
    return (
      <div className={`presence-editor-container presence-editor-loading ${className || ''}`} style={containerStyle}>
        <div className="presence-editor-loading-indicator">Loading editor...</div>
      </div>
    );
  }

  return (
    <div className={`presence-editor-container ${className || ''}`} style={containerStyle}>
      {/* Collaborator indicator */}
      {showCollaboratorCount && collaborators.length > 0 && (
        <div className="presence-editor-collaborators">
          {renderCollaborators ? (
            renderCollaborators(collaborators)
          ) : (
            <div className="presence-editor-collaborators-default">
              {collaborators.slice(0, 5).map((user) => (
                <div
                  key={user.id}
                  className="presence-editor-collaborator-avatar"
                  style={{ backgroundColor: user.color }}
                  title={user.name}
                >
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} />
                  ) : (
                    <span>{user.name.charAt(0).toUpperCase()}</span>
                  )}
                </div>
              ))}
              {collaborators.length > 5 && (
                <div className="presence-editor-collaborator-more">
                  +{collaborators.length - 5}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Sync status indicator */}
      <div className={`presence-editor-sync-status ${isSynced ? 'synced' : 'syncing'}`}>
        {isSynced ? '✓ Synced' : '⟳ Syncing...'}
      </div>

      {/* Editor content */}
      <EditorContent editor={editor} className="presence-editor-content" />
    </div>
  );
}

export default CollaborativeEditor;
