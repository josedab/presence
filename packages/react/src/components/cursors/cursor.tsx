import type { Cursor as CursorType } from '@presence/core';
import { memo, type CSSProperties } from 'react';

export interface CursorProps<TPresence extends Record<string, unknown>> {
  cursor: CursorType<TPresence>;
  style?: CSSProperties;
  className?: string;
  renderLabel?: (cursor: CursorType<TPresence>) => React.ReactNode;
}

function CursorComponent<TPresence extends Record<string, unknown>>({
  cursor,
  style,
  className,
  renderLabel,
}: CursorProps<TPresence>) {
  const defaultColor = '#000';
  const color =
    (cursor.user.presence as { color?: string })?.color ??
    defaultColor;

  const name =
    (cursor.user.presence as { name?: string })?.name ??
    cursor.user.id.slice(0, 8);

  return (
    <div
      className={className}
      style={{
        position: 'fixed',
        left: cursor.x,
        top: cursor.y,
        pointerEvents: 'none',
        zIndex: 9999,
        transform: 'translate(-2px, -2px)',
        ...style,
      }}
    >
      {/* Cursor arrow */}
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        style={{ display: 'block' }}
      >
        <path
          d="M5.65376 12.4563L5.67254 12.4504L5.69085 12.4428C5.75586 12.4158 5.8074 12.3673 5.84196 12.3026C5.87581 12.2393 5.89088 12.1651 5.88486 12.0913L5.36169 2.17103C5.35569 2.09854 5.32858 2.03011 5.28494 1.9745C5.23918 1.91624 5.17707 1.87503 5.10785 1.85732C5.03755 1.83934 4.96389 1.84611 4.89797 1.87654C4.83339 1.90634 4.78039 1.95773 4.74743 2.02257L1.10328 9.22183C1.06997 9.28719 1.05854 9.36239 1.07091 9.43524C1.08326 9.50789 1.11856 9.57425 1.17143 9.62453L4.74098 12.3609C4.79411 12.4114 4.86108 12.4421 4.93215 12.449C5.00412 12.456 5.07599 12.4389 5.13641 12.4007C5.19768 12.362 5.24447 12.3039 5.27 12.2361L5.65376 12.4563Z"
          fill={color}
          stroke="white"
          strokeWidth="1.5"
        />
      </svg>

      {/* Label */}
      {renderLabel ? (
        renderLabel(cursor)
      ) : (
        <div
          style={{
            position: 'absolute',
            left: 16,
            top: 16,
            backgroundColor: color,
            color: 'white',
            padding: '2px 6px',
            borderRadius: 4,
            fontSize: 12,
            fontWeight: 500,
            whiteSpace: 'nowrap',
            boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
          }}
        >
          {name}
        </div>
      )}
    </div>
  );
}

export const Cursor = memo(CursorComponent) as typeof CursorComponent;
