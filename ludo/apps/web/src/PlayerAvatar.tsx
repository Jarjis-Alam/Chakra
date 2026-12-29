import React, { useId } from 'react';
import { SeatGlyph } from './SeatGlyph';
import { useSeasonalTheme } from './seasonalTheme';

export type AvatarId = 'raja' | 'rani' | 'prince' | 'scholar' | 'warrior' | 'mystic';

export const AVATAR_OPTIONS: ReadonlyArray<{
  id: AvatarId;
  label: string;
  title: string;
}> = [
  { id: 'raja', label: 'Maharaja', title: 'Golden Crown' },
  { id: 'rani', label: 'Maharani', title: 'Emerald & Ruby' },
  { id: 'prince', label: 'Shahzada', title: 'Royal Turban' },
  { id: 'scholar', label: 'Vizier', title: 'Scribe & Spectacles' },
  { id: 'warrior', label: 'Senapati', title: 'Crested Helm' },
  { id: 'mystic', label: 'Maestro', title: 'Moon Crescent' },
];

const DEFAULT_SEAT_AVATARS: readonly AvatarId[] = [
  'raja',
  'prince',
  'warrior',
  'scholar',
  'mystic',
  'rani',
  'prince',
  'scholar',
];

export const resolveAvatarId = (avatarId?: string, seat = 0): AvatarId => {
  const normalized = String(avatarId || '').trim().toLowerCase() as AvatarId;
  if (AVATAR_OPTIONS.some((opt) => opt.id === normalized)) return normalized;
  return DEFAULT_SEAT_AVATARS[((seat % 8) + 8) % 8];
};

export interface PlayerAvatarProps {
  seat: number;
  name?: string;
  avatarId?: string;
  isHost?: boolean;
  size?: number;
  className?: string;
  showCrown?: boolean;
  showSeatBadge?: boolean;
  isActiveTurn?: boolean;
  turnProgress?: number;
  isUrgent?: boolean;
}

const SEAT_COLORS = [
  '#ED3945',
  '#08A66A',
  '#FFAA13',
  '#3978F6',
  '#8B5CF6',
  '#F97316',
  '#06B6D4',
  '#EC4899',
];
const SEAT_BG_COLORS = [
  '#3D1E2A',
  '#1E382B',
  '#3D311A',
  '#1A294A',
  '#2D1D4E',
  '#3E2212',
  '#103542',
  '#3F172B',
];

/**
 * Illustrated Chakra Palace Avatar portraits supporting both seat colors and
 * customizable royal character selections.
 */
export const PlayerAvatar: React.FC<PlayerAvatarProps> = React.memo(({
  seat = 0,
  name = 'Player',
  avatarId,
  isHost = false,
  size = 42,
  className = '',
  showCrown = true,
  showSeatBadge = true,
  isActiveTurn = false,
  turnProgress = 1,
  isUrgent = false,
}) => {
  const { isWinter } = useSeasonalTheme();
  const uid = useId().replace(/:/g, '');
  const ringColor = SEAT_COLORS[((seat % 8) + 8) % 8] || '#ED3945';
  const bgColor = SEAT_BG_COLORS[((seat % 8) + 8) % 8] || '#3D1E2A';
  const portrait = resolveAvatarId(avatarId, seat);
  const clipId = `avatarClip-${uid}`;
  const clampedProgress = Math.max(0, Math.min(1, turnProgress));
  const arcCircumference = 2 * Math.PI * 22;
  const arcOffset = arcCircumference * (1 - clampedProgress);

  return (
    <div
      className={`player-avatar-wrapper relative inline-flex items-center justify-center ${
        isWinter ? 'is-winter-avatar' : ''
      } ${className}`}
      style={{ width: size, height: size }}
      title={`${name}${isHost ? ' (Host)' : ''}`}
    >
      {isActiveTurn && (
        <svg
          className={`avatar-turn-ring ${isUrgent ? 'is-urgent' : ''}`}
          viewBox="0 0 48 48"
          aria-hidden="true"
        >
          <circle
            cx="24"
            cy="24"
            r="22"
            fill="none"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth="2.8"
          />
          <circle
            cx="24"
            cy="24"
            r="22"
            fill="none"
            stroke={isUrgent ? '#fb7185' : isWinter ? '#9be0ff' : '#ffd34e'}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray={arcCircumference}
            strokeDashoffset={arcOffset}
            transform="rotate(-90 24 24)"
          />
        </svg>
      )}
      {isWinter && size >= 34 && (
        <span className="avatar-winter-frost-rim" aria-hidden="true" />
      )}
      {showSeatBadge && (
        <span className="avatar-seat-badge" aria-hidden="true">
          <SeatGlyph seat={seat} size={8} tone="cream" />
        </span>
      )}
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        className="rounded-full overflow-visible"
        style={{
          border: `2.5px solid ${ringColor}`,
          borderRadius: '50%',
          backgroundColor: bgColor,
          boxShadow: `0 2px 8px rgba(0, 0, 0, 0.4), 0 0 10px ${ringColor}40`,
        }}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <circle cx="24" cy="24" r="22" />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          {portrait === 'raja' && (
            <g>
              <rect width="48" height="48" fill="#FBBF24" opacity="0.16" />
              <circle cx="24" cy="46" r="15" fill="#1E3A8A" />
              <path d="M18 33 L24 38 L30 33" fill="none" stroke="#F6C548" strokeWidth="2" strokeLinecap="round" />
              <circle cx="24" cy="25" r="10.2" fill="#E0A96D" />
              <path d="M15 20 L16 12 L21 15 L24 9 L27 15 L32 12 L33 20 Z" fill="#F5B82E" stroke="#6C4105" strokeWidth="1" />
              <circle cx="24" cy="14" r="1.4" fill="#DC2626" />
              <circle cx="20.5" cy="24.2" r="1.3" fill="#1E293B" />
              <circle cx="27.5" cy="24.2" r="1.3" fill="#1E293B" />
              <path d="M18 28 Q21 26.5 24 28 Q27 26.5 30 28" fill="none" stroke="#2D1B10" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M21 30.2 Q24 32 27 30.2" fill="none" stroke="#8C4E24" strokeWidth="1.1" strokeLinecap="round" />
            </g>
          )}

          {portrait === 'rani' && (
            <g>
              <rect width="48" height="48" fill="#10B981" opacity="0.16" />
              <circle cx="24" cy="46" r="15" fill="#0F766E" />
              <path d="M14 27 C14 14 18 11 24 11 C30 11 34 14 34 27 L31 32 L17 32 Z" fill="#1F1610" />
              <circle cx="24" cy="25" r="10" fill="#ECC098" />
              <path d="M14 21 C15 14 20 12 24 12 C28 12 33 14 34 21 C30 17 27 16 24 17 C21 16 18 17 14 21 Z" fill="#1F1610" />
              <path d="M24 12 V17" stroke="#F6C548" strokeWidth="1.2" />
              <circle cx="24" cy="18.5" r="1.8" fill="#E11D48" stroke="#F6C548" strokeWidth="0.9" />
              <circle cx="14.5" cy="28" r="1.7" fill="#F6C548" />
              <circle cx="33.5" cy="28" r="1.7" fill="#F6C548" />
              <circle cx="20.6" cy="24.6" r="1.25" fill="#1E293B" />
              <circle cx="27.4" cy="24.6" r="1.25" fill="#1E293B" />
              <path d="M21.2 28.5 Q24 31 26.8 28.5" fill="none" stroke="#9F3B36" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          )}

          {portrait === 'prince' && (
            <g>
              <rect width="48" height="48" fill="#3B82F6" opacity="0.16" />
              <circle cx="24" cy="46" r="15" fill="#059669" />
              <circle cx="24" cy="25.5" r="10.2" fill="#F3C59E" />
              <path d="M14 20 C14 12 19 10 24 10 C29 10 34 12 34 20 Z" fill="#D92D20" />
              <path d="M14 18 Q24 13 34 18" fill="none" stroke="#F6C548" strokeWidth="2.2" />
              <circle cx="24" cy="15" r="2" fill="#F6C548" />
              <path d="M24 13 C26 9 29 9 30 12" fill="none" stroke="#FFF4C2" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="20.5" cy="25.2" r="1.3" fill="#1E293B" />
              <circle cx="27.5" cy="25.2" r="1.3" fill="#1E293B" />
              <path d="M21 29.2 Q24 32 27 29.2" fill="none" stroke="#9A5B25" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          )}

          {portrait === 'scholar' && (
            <g>
              <rect width="48" height="48" fill="#8B5CF6" opacity="0.16" />
              <circle cx="24" cy="46" r="15" fill="#7C2D12" />
              <circle cx="24" cy="25" r="10.2" fill="#E8B98D" />
              <path d="M14 20 C14 13 18 11 24 11 C30 11 34 13 34 20 Z" fill="#1E293B" />
              <rect x="14" y="18" width="20" height="3.2" rx="1.5" fill="#F59E0B" />
              <circle cx="20" cy="24.8" r="3" fill="none" stroke="#F6C548" strokeWidth="1.15" />
              <circle cx="28" cy="24.8" r="3" fill="none" stroke="#F6C548" strokeWidth="1.15" />
              <line x1="23" y1="24.8" x2="25" y2="24.8" stroke="#F6C548" strokeWidth="1.15" />
              <circle cx="20" cy="24.8" r="1.15" fill="#1E293B" />
              <circle cx="28" cy="24.8" r="1.15" fill="#1E293B" />
              <path d="M21 29.4 Q24 31.6 27 29.4" fill="none" stroke="#8C4E24" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          )}

          {portrait === 'warrior' && (
            <g>
              <rect width="48" height="48" fill="#F59E0B" opacity="0.16" />
              <circle cx="24" cy="46" r="15" fill="#334155" />
              <circle cx="24" cy="25" r="10.2" fill="#D89B64" />
              <path d="M13 21 C13 12 18 9.5 24 9.5 C30 9.5 35 12 35 21 L32 23 L29 19 H19 L16 23 Z" fill="#475569" stroke="#F6C548" strokeWidth="1" />
              <path d="M24 7 L26 12 H22 Z" fill="#F59E0B" />
              <circle cx="20.5" cy="24.6" r="1.3" fill="#0F172A" />
              <circle cx="27.5" cy="24.6" r="1.3" fill="#0F172A" />
              <path d="M19 22.2 L22.2 23.2 M29 22.2 L25.8 23.2" stroke="#1E293B" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M20.8 29.2 Q24 31 27.2 29.2" fill="none" stroke="#7C3F19" strokeWidth="1.25" strokeLinecap="round" />
            </g>
          )}

          {portrait === 'mystic' && (
            <g>
              <rect width="48" height="48" fill="#6366F1" opacity="0.18" />
              <circle cx="24" cy="46" r="15" fill="#4338CA" />
              <circle cx="24" cy="25" r="10.2" fill="#ECC098" />
              <path d="M13 22 C13 13 18 10 24 10 C30 10 35 13 35 22 C31 18 28 17 24 17 C20 17 17 18 13 22 Z" fill="#312E81" />
              <path d="M22.2 14.2 A2.6 2.6 0 1 0 26.2 14.2 A2 2 0 1 1 22.2 14.2 Z" fill="#FDE68A" />
              <circle cx="24" cy="21" r="1.1" fill="#F59E0B" />
              <circle cx="20.5" cy="24.8" r="1.25" fill="#1E293B" />
              <circle cx="27.5" cy="24.8" r="1.25" fill="#1E293B" />
              <path d="M21.2 29 Q24 31.4 26.8 29" fill="none" stroke="#8C4E24" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          )}
        </g>
      </svg>

      {isHost && showCrown && (
        <div
          className="host-crown-badge absolute -bottom-1 -right-1 flex items-center justify-center rounded-full"
          style={{
            width: size * 0.42,
            height: size * 0.42,
            backgroundColor: '#FFC83D',
            boxShadow: '0 2px 4px rgba(0, 0, 0, 0.6)',
            border: '1.5px solid #111329',
          }}
          title="Room Host"
          aria-label="Room Host"
        >
          <span style={{ fontSize: size * 0.24, lineHeight: 1 }}>👑</span>
        </div>
      )}
    </div>
  );
});
