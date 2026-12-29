import React, { useEffect, useMemo, useRef } from 'react';
import { AudioEngine } from './AudioEngine';
import type { BoardThemeId } from './board/palette';
import { LobbyCrownSvg, LobbyJharokhaFrame, LobbyPalaceBackdrop } from './LobbyArtwork';
import { PlayerAvatar } from './PlayerAvatar';
import {
  VictoryCartoucheBgSvg,
  VictoryCrownSvg,
  VictoryMughalPawnSvg,
  VictoryRankWreathSvg,
  VictoryStageFloorSvg,
} from './VictoryArtwork';
import { useSeasonalTheme } from './seasonalTheme';
import { WinterSnowCap } from './WinterPrimitives';
import { D3OdometerNumber } from './motion/D3Odometer';
import { useD3InteractiveTilt } from './motion/useD3Motion';

export interface VictoryPlayer {
  id: string;
  name: string;
  avatarId?: string;
  isBot?: boolean;
  color: string;
  seat: number;
  tokensHome: number;
}

export interface VictoryMatchStats {
  startedAt: number;
  finishedAt?: number;
  rolls: number;
  captures: number;
  safeMoves: number;
}

export interface VictoryAward {
  key: 'hunter' | 'fortress' | 'lucky_sixes' | 'blitz_mvp';
  title: string;
  description: string;
  seat: number;
  playerName: string;
  xpBonus: number;
}

export interface VictoryPodiumProps {
  roomCode: string;
  winnerSeat: number;
  rankings?: number[];
  players: VictoryPlayer[];
  sessionId: string;
  hostId: string;
  rematching: boolean;
  rematchReadyIds?: string[];
  message?: string;
  stats?: VictoryMatchStats | null;
  mode?: 'classic' | 'team' | 'blitz';
  winningTeam?: 0 | 1 | null;
  scores?: number[];
  awards?: VictoryAward[];
  boardTheme?: BoardThemeId;
  onRematch: () => void;
  onToggleReady?: () => void;
  onLeave: () => void;
  onShare: () => void;
}

const Laurel: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 60 132" className={`victory-laurel ${className}`} aria-hidden="true">
    <path
      d="M44 12C27 34 20 62 26 88c5 18 14 28 25 33"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <g fill="currentColor">
      <ellipse cx="31" cy="20" rx="13" ry="5.4" transform="rotate(-54 31 20)" />
      <ellipse cx="41" cy="30" rx="11" ry="4.8" transform="rotate(-30 41 30)" />
      <ellipse cx="22" cy="38" rx="13" ry="5.4" transform="rotate(-66 22 38)" />
      <ellipse cx="35" cy="49" rx="11" ry="4.8" transform="rotate(-42 35 49)" />
      <ellipse cx="17" cy="58" rx="13" ry="5.4" transform="rotate(-80 17 58)" />
      <ellipse cx="31" cy="69" rx="11" ry="4.8" transform="rotate(-56 31 69)" />
      <ellipse cx="16" cy="79" rx="13" ry="5.4" transform="rotate(-94 16 79)" />
      <ellipse cx="29" cy="90" rx="11" ry="4.8" transform="rotate(-70 29 90)" />
      <ellipse cx="22" cy="102" rx="12" ry="5" transform="rotate(-110 22 102)" />
      <ellipse cx="33" cy="112" rx="10" ry="4.4" transform="rotate(-88 33 112)" />
    </g>
  </svg>
);

const DiceIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
    <circle cx="15.5" cy="15.5" r="1.5" fill="currentColor" />
    <circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" />
    <circle cx="8.5" cy="15.5" r="1.2" fill="currentColor" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
  </svg>
);

const SwordsIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 3h4l9 9-2 2-9-9V3Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M20 3h-4l-9 9 2 2 9-9V3Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M6.5 17.5 3 21M17.5 17.5 21 21" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

const ShieldIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 3 4.5 6v6c0 4.3 3 7.6 7.5 9 4.5-1.4 7.5-4.7 7.5-9V6Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="m12 8.5 1.3 2.7 3 .4-2.2 2.1.6 3-2.7-1.5-2.7 1.5.6-3-2.2-2.1 3-.4Z" fill="currentColor" />
  </svg>
);

const StopwatchIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="14" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 14V10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M9.5 4h5M12 4v2.8M18.4 7.6l1.4-1.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const PlayIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5.5 18.5 12 8 18.5Z" fill="currentColor" />
  </svg>
);

const HomeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M4 11 12 4l8 7v8.5H4Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path d="M10 19.5v-5h4v5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
  </svg>
);

const ShareIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="6" cy="12" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.9" />
    <circle cx="17.5" cy="6" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.9" />
    <circle cx="17.5" cy="18" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.9" />
    <path d="m8.2 10.9 7.1-3.8M8.2 13.1l7.1 3.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

const formatDuration = (stats: VictoryMatchStats) => {
  const end = stats.finishedAt ?? Date.now();
  const totalSeconds = Math.max(0, Math.round((end - stats.startedAt) / 1000));
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
};

const ordinalLabel = (place: number): string =>
  place === 1 ? '1st' : place === 2 ? '2nd' : place === 3 ? '3rd' : `${place}th`;

/**
 * Victory scene: Midnight Palace Jharokha arch with crowned Mughal hero pawn,
 * crimson VICTORY! cartouche, ranked strip / cards, and rematch actions.
 */
export const VictoryPodium: React.FC<VictoryPodiumProps> = ({
  roomCode,
  winnerSeat,
  rankings = [],
  players,
  sessionId,
  hostId,
  rematching,
  rematchReadyIds = [],
  message,
  stats,
  mode = 'classic',
  winningTeam = null,
  scores,
  awards,
  boardTheme = 'ivory',
  onRematch,
  onToggleReady,
  onLeave,
  onShare,
}) => {
  const { isWinter } = useSeasonalTheme();
  useEffect(() => {
    AudioEngine.playVictory();
  }, []);

  const rankedSeats = rankings.length > 0 ? rankings : [winnerSeat];
  const firstSeat = rankedSeats[0] ?? winnerSeat;
  const firstPlayer = players.find((p) => p.seat === firstSeat);

  const rankedOrderPlayers = useMemo(() => {
    const ordered: VictoryPlayer[] = [];
    const seen = new Set<string>();
    for (const seat of rankedSeats) {
      const p = players.find((pl) => pl.seat === seat);
      if (p && !seen.has(p.id)) {
        seen.add(p.id);
        ordered.push(p);
      }
    }
    players
      .filter((p) => !seen.has(p.id))
      .sort((a, b) => b.tokensHome - a.tokensHome || a.seat - b.seat)
      .forEach((p) => ordered.push(p));
    return ordered;
  }, [players, rankedSeats]);

  const isHost = hostId === sessionId;
  const localSeat = players.find((p) => p.id === sessionId)?.seat;
  const isWinner =
    mode === 'team' && winningTeam !== null && winningTeam !== undefined
      ? localSeat !== undefined && localSeat % 2 === winningTeam
      : firstPlayer?.id === sessionId;

  const podium = useMemo(
    () =>
      rankedOrderPlayers
        .slice(0, 4)
        .map((player, idx) => ({ player, place: idx + 1 }))
        .reverse(),
    [rankedOrderPlayers]
  );

  const orderedRanks = useMemo(
    () => rankedOrderPlayers.map((player, idx) => ({ player, place: idx + 1 })),
    [rankedOrderPlayers]
  );
  const teamLabel = players.length >= 7 ? '4v4' : players.length >= 5 ? '3v3' : '2v2';
  const duration = stats ? formatDuration(stats) : null;
  const stageRef = useRef<HTMLDivElement | null>(null);
  useD3InteractiveTilt(stageRef, { maxDeg: 3.5, maxShiftPx: 4 });

  return (
    <div className="victory-screen">
      <LobbyPalaceBackdrop boardTheme={boardTheme} />

      <div className="victory-confetti-layer" aria-hidden="true">
        {[...Array(14)].map((_, i) => {
          const isWinterFlake = isWinter && i % 2 === 0;
          return (
            <span
              key={i}
              className={`confetti-particle particle-${i % 5} ${i % 3 === 0 ? 'particle-petal' : ''} ${
                isWinter ? (isWinterFlake ? 'is-winter-flake' : 'is-winter-diamond') : ''
              }`}
              style={{
                left: `${(i * 7.1 + 3) % 96}%`,
                animationDelay: `${(i * 0.08).toFixed(2)}s`,
                animationDuration: `${2.1 + ((i * 0.19) % 1.1)}s`,
              }}
            >
              {isWinterFlake && (
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M12 2 V22 M3.34 7 L20.66 17 M3.34 17 L20.66 7" />
                </svg>
              )}
            </span>
          );
        })}
      </div>

      <div className="victory-content">
        <div className="victory-jharokha-shell">
          <LobbyJharokhaFrame apexVariant="diamond" idPrefix="victory" />
          <div className="victory-chamber-confetti" aria-hidden="true">
            <span className="victory-firework fw-left" />
            <span className="victory-firework fw-right" />
            {[...Array(10)].map((_, i) => (
              <span
                key={i}
                className={`victory-ribbon-piece particle-${i % 5}`}
                style={{
                  left: i % 2 === 0 ? `${6 + (i * 2.4) % 14}%` : `${80 + (i * 2.1) % 14}%`,
                  top: `${26 + ((i * 9) % 44)}%`,
                  transform: `rotate(${(i * 37) % 180}deg)`,
                }}
              />
            ))}
          </div>
          <div className="victory-jharokha-content">
            <header className="victory-head">
              <VictoryCrownSvg />
              <div className="victory-plate-row">
                <Laurel className="victory-laurel-left" />
                <div className="victory-plate">
                  <VictoryCartoucheBgSvg />
                  <h1 className="victory-title">{isWinner || mode === 'team' ? 'VICTORY!' : isWinter ? 'WINTER MATCH' : 'VICTORY!'}</h1>
                </div>
                <Laurel className="victory-laurel-right" />
              </div>
              <p className="victory-subtitle">
                {mode === 'team' && winningTeam !== null && winningTeam !== undefined
                  ? players.length > 4
                    ? winningTeam === 0
                      ? `TEAM GOLD (SEATS 1,3,5${players.length > 6 ? ',7' : ''}) WINS!`
                      : `TEAM EMERALD (SEATS 2,4,6${players.length > 6 ? ',8' : ''}) WINS!`
                    : winningTeam === 0
                      ? 'TEAM GOLD (RED + YELLOW) WINS!'
                      : 'TEAM EMERALD (GREEN + BLUE) WINS!'
                  : firstPlayer
                    ? isWinner
                      ? 'YOU WON THE MATCH'
                      : `${firstPlayer.name.toUpperCase()} WON THE MATCH`
                    : 'MATCH COMPLETE'}
              </p>
              {mode === 'team' && (
                <div className="victory-team-banner">
                  Team {teamLabel} · {isWinner ? 'Your Partnership Triumphed!' : 'Partnership Victory'}
                </div>
              )}
              <p className="victory-room">Room #{roomCode}</p>
            </header>

            <div ref={stageRef} className="victory-stage" data-winner-color={firstPlayer?.color || 'yellow'}>
              <VictoryStageFloorSvg />
              <div className="victory-champion-beam" aria-hidden="true" />
              <div className="victory-winner-halo" aria-hidden="true" />
              <div className="victory-rays" aria-hidden="true" />
              <div className="victory-stage-glow" aria-hidden="true" />
              <span className="victory-stage-spark spark-1" aria-hidden="true" />
              <span className="victory-stage-spark spark-2" aria-hidden="true" />
              <span className="victory-stage-spark spark-3" aria-hidden="true" />
              <span className="victory-stage-spark spark-4" aria-hidden="true" />
              {podium.map((entry) => (
                <div
                  key={entry.player.id}
                  className={`victory-disc victory-disc-${entry.place} disc-${entry.player.color}`}
                  title={`${entry.player.name} — ${ordinalLabel(entry.place)} place`}
                  aria-label={`${entry.player.name}, place ${entry.place}`}
                >
                  <VictoryMughalPawnSvg
                    color={entry.player.color}
                    crowned={entry.place === 1}
                    uid={`${entry.place}-${entry.player.seat}`}
                  />
                </div>
              ))}
            </div>

            {stats && (
              <div className="victory-statcard">
                <div className="victory-stat">
                  <DiceIcon />
                  <span>Turns</span>
                  <strong><D3OdometerNumber value={stats.rolls} durationMs={520} /></strong>
                </div>
                <div className="victory-stat">
                  <SwordsIcon />
                  <span>Captures</span>
                  <strong><D3OdometerNumber value={stats.captures} durationMs={560} /></strong>
                </div>
                <div className="victory-stat">
                  <ShieldIcon />
                  <span>Safe Moves</span>
                  <strong><D3OdometerNumber value={stats.safeMoves} durationMs={580} /></strong>
                </div>
                <div className="victory-stat">
                  <StopwatchIcon />
                  <span>Duration</span>
                  <strong className="d3-tnum">{duration}</strong>
                </div>
              </div>
            )}

            {awards && awards.length > 0 && (
              <div className="victory-awards-grid" aria-label="Match accolades">
                {awards.map((award, idx) => (
                  <span
                    key={`${award.key}-${award.seat}`}
                    className="victory-award-chip d3-stagger-in"
                    style={{ '--d3-idx': idx } as React.CSSProperties}
                    title={`+${award.xpBonus} XP`}
                  >
                    <span>
                      {award.key === 'hunter'
                        ? '⚔️'
                        : award.key === 'fortress'
                          ? '🛡️'
                          : award.key === 'blitz_mvp'
                            ? '⚡'
                            : '🎲'}
                    </span>
                    <span>
                      {award.title}: <em>{award.playerName}</em> ({award.description})
                    </span>
                  </span>
                ))}
              </div>
            )}

            {orderedRanks.length > 0 && (
              <div className="victory-order" aria-label="Final standings">
                {orderedRanks.map((entry, idx) => {
                  const displayName = entry.player.id === sessionId ? 'You' : entry.player.name;
                  const wreathVariant =
                    entry.place === 1 ? 'gold' : entry.place === 2 ? 'silver' : 'bronze';
                  const isReady = entry.player.isBot || rematchReadyIds.includes(entry.player.id);
                  return (
                    <div
                      key={entry.player.id}
                      className={`victory-rank-entry d3-stagger-in ${entry.place === 1 ? 'is-first' : ''}`}
                      style={{ '--d3-idx': idx } as React.CSSProperties}
                    >
                      <div className="victory-rank-badge-col">
                        <VictoryRankWreathSvg variant={wreathVariant} />
                        {entry.place === 1 && (
                          <span className="victory-rank-crown-mini" aria-hidden="true">
                            <LobbyCrownSvg />
                          </span>
                        )}
                        <span className="victory-rank-ordinal">{ordinalLabel(entry.place)}</span>
                      </div>
                      <div className="victory-rank-player-row">
                        <span className="victory-rank-avatar-wrap">
                          <PlayerAvatar
                            seat={entry.player.seat}
                            name={entry.player.name}
                            avatarId={entry.player.avatarId}
                            size={30}
                            isHost={false}
                          />
                        </span>
                        <i className={`victory-rank-orb orb-${entry.player.color}`} aria-hidden="true" />
                        <span className="victory-rank-name">{displayName}</span>
                      </div>
                      {mode === 'blitz' && scores && (
                        <span className="victory-blitz-score-tag">
                          <D3OdometerNumber value={scores[entry.player.seat] ?? 0} suffix=" pts" durationMs={480} />
                        </span>
                      )}
                      {isReady && (
                        <span className="victory-ready-pill" title="Ready for rematch">
                          ✓ Ready
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {(() => {
              const readySet = new Set(rematchReadyIds);
              players.forEach((p) => {
                if (p.isBot) readySet.add(p.id);
              });
              const readyCount = players.filter((p) => readySet.has(p.id)).length;
              const amReady = readySet.has(sessionId);
              return (
                <>
                  <div className="victory-actions">
                    {isHost ? (
                      <button
                        type="button"
                        className="victory-btn victory-btn-primary winter-cap-host"
                        onClick={onRematch}
                        disabled={rematching}
                      >
                        <WinterSnowCap variant="cta-create" />
                        <PlayIcon />
                        {rematching
                          ? 'Starting…'
                          : readyCount > 0 && players.some((p) => !p.isBot && p.id !== hostId)
                          ? `Play Again (${readyCount}/${players.length})`
                          : 'Play Again'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`victory-btn winter-cap-host ${amReady ? 'victory-btn-ready-active' : 'victory-btn-primary'}`}
                        onClick={onToggleReady || onRematch}
                        disabled={rematching}
                      >
                        <WinterSnowCap variant="cta-create" />
                        <PlayIcon />
                        {amReady ? '✓ Ready for Rematch' : 'Ready for Rematch'}
                      </button>
                    )}
                    <button type="button" className="victory-btn victory-btn-secondary winter-cap-host" onClick={onLeave}>
                      <WinterSnowCap variant="pill" />
                      <HomeIcon />
                      Back to Lobby
                    </button>
                    <button
                      type="button"
                      className="victory-btn-icon"
                      onClick={onShare}
                      aria-label="Share room code"
                      title="Share room"
                    >
                      <ShareIcon />
                    </button>
                  </div>
                  {players.some((p) => !p.isBot && p.id !== hostId) && (
                    <p className="victory-ready-summary">
                      {isHost
                        ? `${readyCount} of ${players.length} ready — Play Again starts when you're ready`
                        : amReady
                        ? 'Waiting for the host to start Play Again…'
                        : 'Tap Ready so the host knows you want a rematch'}
                    </p>
                  )}
                </>
              );
            })()}

            {message && <p className="victory-notice-msg">{message}</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VictoryPodium;
