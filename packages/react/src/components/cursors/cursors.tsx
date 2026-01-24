import type { Cursor as CursorType } from '@presence/core';
import { type CSSProperties } from 'react';

import { useCursors } from '../../hooks/use-cursors';

import { Cursor } from './cursor';

export interface CursorsProps<TPresence extends Record<string, unknown>> {
  /**
   * Custom cursor style
   */
  cursorStyle?: CSSProperties;

  /**
   * Custom cursor class name
   */
  cursorClassName?: string;

  /**
   * Custom label renderer
   */
  renderLabel?: (cursor: CursorType<TPresence>) => React.ReactNode;

  /**
   * Custom cursor renderer (overrides default)
   */
  renderCursor?: (cursor: CursorType<TPresence>) => React.ReactNode;
}

export function Cursors<TPresence extends Record<string, unknown> = Record<string, unknown>>({
  cursorStyle,
  cursorClassName,
  renderLabel,
  renderCursor,
}: CursorsProps<TPresence>) {
  const { cursors } = useCursors<TPresence>();

  return (
    <>
      {Array.from(cursors.values()).map((cursor) =>
        renderCursor ? (
          <div key={cursor.user.connectionId}>{renderCursor(cursor)}</div>
        ) : (
          <Cursor
            key={cursor.user.connectionId}
            cursor={cursor}
            style={cursorStyle}
            className={cursorClassName}
            renderLabel={renderLabel}
          />
        )
      )}
    </>
  );
}
