import type { User } from '@presence/core';
import { type CSSProperties } from 'react';

import { useOthers } from '../../hooks/use-others';
import { useSelf } from '../../hooks/use-self';

export interface PresenceAvatarsProps<TPresence extends Record<string, unknown>> {
  /**
   * Maximum number of avatars to show (default: 5)
   */
  maxAvatars?: number;

  /**
   * Size of avatars in pixels (default: 32)
   */
  size?: number;

  /**
   * Gap between avatars in pixels (default: -8 for overlap)
   */
  gap?: number;

  /**
   * Show self avatar (default: true)
   */
  showSelf?: boolean;

  /**
   * Container style
   */
  style?: CSSProperties;

  /**
   * Container class name
   */
  className?: string;

  /**
   * Custom avatar renderer
   */
  renderAvatar?: (user: User<TPresence>, isSelf: boolean) => React.ReactNode;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getContrastColor(hexColor: string): string {
  // Remove # if present
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 128 ? '#000' : '#fff';
}

function DefaultAvatar<TPresence extends Record<string, unknown>>({
  user,
  size,
  isSelf,
}: {
  user: User<TPresence>;
  size: number;
  isSelf: boolean;
}) {
  const presence = user.presence as { name?: string; color?: string; avatar?: string };
  const name = presence.name ?? user.id.slice(0, 8);
  const color = presence.color ?? '#888';
  const avatar = presence.avatar;

  return (
    <div
      title={isSelf ? `${name} (You)` : name}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor: color,
        color: getContrastColor(color),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.4,
        fontWeight: 600,
        border: isSelf ? '2px solid #fff' : '2px solid transparent',
        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        overflow: 'hidden',
      }}
    >
      {avatar ? (
        <img
          src={avatar}
          alt={name}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      ) : (
        getInitials(name)
      )}
    </div>
  );
}

export function PresenceAvatars<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>({
  maxAvatars = 5,
  size = 32,
  gap = -8,
  showSelf = true,
  style,
  className,
  renderAvatar,
}: PresenceAvatarsProps<TPresence>) {
  const self = useSelf<TPresence>();
  const others = useOthers<TPresence>();

  const allUsers = showSelf && self ? [self, ...others] : [...others];
  const visibleUsers = allUsers.slice(0, maxAvatars);
  const remainingCount = Math.max(0, allUsers.length - maxAvatars);

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        ...style,
      }}
    >
      {visibleUsers.map((user, index) => (
        <div
          key={user.connectionId}
          style={{
            marginLeft: index === 0 ? 0 : gap,
            zIndex: visibleUsers.length - index,
          }}
        >
          {renderAvatar ? (
            renderAvatar(user, user.isSelf)
          ) : (
            <DefaultAvatar user={user} size={size} isSelf={user.isSelf} />
          )}
        </div>
      ))}

      {remainingCount > 0 && (
        <div
          style={{
            marginLeft: gap,
            width: size,
            height: size,
            borderRadius: '50%',
            backgroundColor: '#e0e0e0',
            color: '#666',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: size * 0.35,
            fontWeight: 600,
            border: '2px solid #fff',
            boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
          }}
        >
          +{remainingCount}
        </div>
      )}
    </div>
  );
}
