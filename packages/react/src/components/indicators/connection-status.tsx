import { ConnectionState } from '@presence/core';
import { type CSSProperties } from 'react';

import { usePresenceClient } from '../../context/presence-context';

export interface ConnectionStatusProps {
  /**
   * Show text label (default: true)
   */
  showLabel?: boolean;

  /**
   * Container style
   */
  style?: CSSProperties;

  /**
   * Container class name
   */
  className?: string;

  /**
   * Custom labels for each state
   */
  labels?: Partial<Record<ConnectionState, string>>;

  /**
   * Custom colors for each state
   */
  colors?: Partial<Record<ConnectionState, string>>;
}

const DEFAULT_LABELS: Record<ConnectionState, string> = {
  [ConnectionState.DISCONNECTED]: 'Disconnected',
  [ConnectionState.CONNECTING]: 'Connecting...',
  [ConnectionState.CONNECTED]: 'Connected',
  [ConnectionState.RECONNECTING]: 'Reconnecting...',
  [ConnectionState.FAILED]: 'Connection Failed',
};

const DEFAULT_COLORS: Record<ConnectionState, string> = {
  [ConnectionState.DISCONNECTED]: '#888',
  [ConnectionState.CONNECTING]: '#f59e0b',
  [ConnectionState.CONNECTED]: '#10b981',
  [ConnectionState.RECONNECTING]: '#f59e0b',
  [ConnectionState.FAILED]: '#ef4444',
};

export function ConnectionStatus({
  showLabel = true,
  style,
  className,
  labels = {},
  colors = {},
}: ConnectionStatusProps) {
  const { connectionState } = usePresenceClient();

  const label = labels[connectionState] ?? DEFAULT_LABELS[connectionState];
  const color = colors[connectionState] ?? DEFAULT_COLORS[connectionState];

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        ...style,
      }}
    >
      <div
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          backgroundColor: color,
          animation:
            connectionState === ConnectionState.CONNECTING ||
            connectionState === ConnectionState.RECONNECTING
              ? 'pulse 1.5s infinite'
              : 'none',
        }}
      />
      {showLabel && (
        <span
          style={{
            fontSize: 12,
            color: '#666',
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
