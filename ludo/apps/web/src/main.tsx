import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { io, Socket } from 'socket.io-client';
import {
  chooseBotMove,
  COLORS,
  DEFAULT_BLITZ_DURATION_MS,
  DEFAULT_TURN_DURATION_MS,
  effectiveActionSeat,
  finishBlitzGame,
  forfeitTurn,
  initialState,
  legalTokens,
  moveToken as engineMoveToken,
  normalizeRules,
  resolveBoardSize,
  resolveGameRules,
  roll as engineRoll,
  shouldTriggerPitySix,
  startGame,
  teamOf,
  TURN_DURATION_OPTIONS,
  type BoardSize,
  type BotDifficulty,
  type CaptureTag,
  type GameMode,
  type GameRules,
  type GameState,
  type PlayerIndex,
} from '@ludo/game-engine';
import { AudioEngine } from './AudioEngine';
const Board2D = React.lazy(() => import('./Board2D').then((m) => ({ default: m.Board2D })));
import {
  BOARD_THEME_OPTIONS,
  PAWN_SKIN_OPTIONS,
  resolveBoardTheme,
  resolvePawnSkin,
  type BoardThemeId,
  type PawnSkinId,
} from './board/palette';
import { DiceRoller } from './DiceRoller';
import { ShareModal } from './ShareModal';
import { InfoSheetModal } from './InfoSheetModal';
import { SettingsModal } from './SettingsModal';
import { ActivityFeed, ActivityItem } from './ActivityFeed';
const VictoryPodium = React.lazy(() => import('./VictoryPodium'));
import { EliminationOverlay } from './EliminationOverlay';
import type { EliminationEvent } from './EliminationOverlay';
import { GameBackground } from './GameBackground';
import { D3RubberGroup } from './motion/D3RubberGroup';
import { D3OdometerNumber } from './motion/D3Odometer';
import { D3CrossfadeText } from './motion/D3Crossfade';
import { attachD3TactilePhysics } from './motion/d3TactileController';
import { useD3Impulse } from './motion/useD3Motion';
import { AVATAR_OPTIONS, PlayerAvatar, resolveAvatarId } from './PlayerAvatar';
import { RoomInfoBar } from './RoomInfoBar';
import { TurnIndicatorBar } from './TurnIndicatorBar';
import {
  CrownEmojiBadge,
  HomeBarsSvg,
  HomeBoltSolidSvg,
  HomeBookSolidSvg,
  HomeCenterpieceIllustration,
  HomeCrownSolidSvg,
  HomeExitSvg,
  HomeGearSvg,
  HomeHeroHeader,
  HomePlusSvg,
  HomeScenicBackdrop,
  HomeTrophySvg,
  HomeUsersSolidSvg,
} from './HomeArtwork';
import {
  MatchBrandHeaderSvg,
  MatchBulbSvg,
  MatchChatSvg,
  MatchExitDoorSvg,
  MatchInviteUsersSvg,
  MatchPalaceBackdrop,
} from './BoardOrnamentFrame';
import {
  LobbyButtonFlourishSvg,
  LobbyClipboardSvg,
  LobbyCodeTagSvg,
  LobbyCrownSvg,
  LobbyHourglassSvg,
  LobbyJharokhaFrame,
  LobbyLeaveSvg,
  LobbyPalaceBackdrop,
  LobbyPlaySvg,
  LobbyQrSvg,
  LobbySlotMandalaSvg,
  LobbyUsersSvg,
} from './LobbyArtwork';
import { VictoryMughalPawnSvg } from './VictoryArtwork';
import {
  EntryDividerLotusSvg,
  EntryDoubleDiceSvg,
  EntryInputMandalaSvg,
  EntryKeyIconSvg,
  EntryPalaceBackdropSvg,
  EntryTitleCartouche,
  EntryUserIconSvg,
} from './EntryModalArtwork';
import { AppFooter } from './AppFooter';
import { AppHeader } from './AppHeader';
import {
  CloseIcon,
  GearIcon,
  SpeakerIcon,
} from './AppIcons';
import { Modal } from './Modal';
import { copyTextSafe } from './clipboard';
import {
  buildCanonicalRoomUrl,
  buildRoomShareMessage,
  extractRoomCodeFromLocation,
} from './roomShare';
import { AccountLinkModal } from './AccountLinkModal';
import {
  consumeOAuthUrlFeedback,
  signInWithGoogleOAuth,
  signOutSupabase,
  supabase,
  type AccountType,
  type AchievementItem,
  type ActiveMatchInfo,
  type LinkConflictData,
  type MatchHistoryItem,
  type PlayerProfileAccount,
  type SupabaseAuthSession,
} from './supabaseClient';
import {
  SeasonalEditionSwitchPill,
  WinterSnowCap,
  WinterSnowfallOverlay,
} from './WinterPrimitives';
import {
  SeasonalThemeProvider,
  persistSeasonalEdition,
  readStoredSeasonalEdition,
  resolveSeasonalEdition,
  type SeasonalEditionId,
} from './seasonalTheme';
import type { TurnPhase } from './TurnIndicatorBar';
import { Button } from '@astryxdesign/core/Button';
import { Theme } from '@astryxdesign/core/theme';
import { rollverseTableTheme } from './rollverse-table';
import './fonts.css';
import './design-tokens.css';
import './astryx.css';
import './rollverse-table.css';
import './style.css';
import './home-palace.css';
import './match-palace.css';
import './lobby-palace.css';
import './victory-palace.css';
import './elimination-palace.css';
import './entry-palace.css';
import './menu-palace.css';
import './winter-theme.css';

const socket: Socket = io(import.meta.env.VITE_SERVER_URL || 'http://localhost:3001', {
  autoConnect: false,
  transports: ['websocket', 'polling'],
  auth: { sessionToken: localStorage.getItem('ludo-session') || '' },
});

/** How often the room bar re-measures its round-trip time, and when a probe counts as lost. */
const LATENCY_PROBE_MS = 5000;
const LATENCY_TIMEOUT_MS = 4000;

import {
  type DailyQuestItem,
  type PlayerStatsRecord,
  type TableReaction,
  TABLE_REACTION_PRESETS,
  type Snapshot,
  colorHex,
  SEAT_COLOR_ORDER,
  LOCAL_PASSPLAY_STORAGE_KEY,
  readStoredLocalMatch,
  triggerHaptic,
  useScreenWakeLock,
  useIsDesktop,
} from './matchTypes';
import {
  PlayerTelemetryCard,
  VacantSeatCard,
  QueueCountdownSeconds,
  BlitzTimerStrip,
  MobilePlayerRibbon,
  MobileBottomDock,
} from './MatchHudWidgets';

function App() {
  const isDesktop = useIsDesktop();
  const [name, setName] = useState(localStorage.getItem('ludo_player_name') || '');
  const [avatarId, setAvatarId] = useState<string>(() => resolveAvatarId(localStorage.getItem('ludo_avatar_id') || 'raja'));
  const [authSession, setAuthSession] = useState<SupabaseAuthSession | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authCancelled, setAuthCancelled] = useState(false);
  const [accountType, setAccountType] = useState<AccountType>('guest');
  const [accountProfile, setAccountProfile] = useState<PlayerProfileAccount | null>(null);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [dailyQuests, setDailyQuests] = useState<DailyQuestItem[]>([]);
  const [claimingQuestKey, setClaimingQuestKey] = useState<string | null>(null);
  const [swapSourceSeat, setSwapSourceSeat] = useState<number | null>(null);
  const [mobileLobbyTab, setMobileLobbyTab] = useState<'table' | 'rules'>('table');
  const [kickedNotice, setKickedNotice] = useState<string | null>(null);
  const [matchHistory, setMatchHistory] = useState<MatchHistoryItem[]>([]);
  const [activeMatch, setActiveMatch] = useState<ActiveMatchInfo | null>(null);
  const [quickMatchSheetOpen, setQuickMatchSheetOpen] = useState(false);
  const [queueState, setQueueState] = useState<{
    queued: boolean;
    mode: GameMode;
    targetCount: 2 | 4 | 6 | 8;
    waitingCount: number;
    waitEndsAt?: number;
    serverNow?: number;
  } | null>(null);
  const [isSpectating, setIsSpectating] = useState(false);
  const [spectatePromptCode, setSpectatePromptCode] = useState<string | null>(null);
  const [createFlowMode, setCreateFlowMode] = useState<'online' | 'arena' | 'passplay'>('online');
  const [selectedGameMode, setSelectedGameMode] = useState<GameMode>('classic');
  const [createBoardSize, setCreateBoardSize] = useState<BoardSize>(4);
  const [arenaSize, setArenaSize] = useState<2 | 4 | 6 | 8>(4);
  const [lobbyBotDifficulty, setLobbyBotDifficulty] = useState<BotDifficulty>('balanced');
  const [localMatchState, setLocalMatchState] = useState<GameState | null>(null);
  const [localUndoStack, setLocalUndoStack] = useState<GameState[]>([]);
  const [localPassCount, setLocalPassCount] = useState<2 | 3 | 4 | 5 | 6 | 7 | 8>(2);
  const [localPassNames, setLocalPassNames] = useState<string[]>([
    'Player 1',
    'Player 2',
    'Player 3',
    'Player 4',
    'Player 5',
    'Player 6',
    'Player 7',
    'Player 8',
  ]);
  const [localPassBots, setLocalPassBots] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
  ]);
  const [linkConflict, setLinkConflict] = useState<LinkConflictData | null>(null);
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [myStats, setMyStats] = useState<PlayerStatsRecord | null>(null);
  const [leaderboard, setLeaderboard] = useState<PlayerStatsRecord[]>([]);
  const [seatReactions, setSeatReactions] = useState<Record<number, TableReaction | undefined>>({});
  const [reactionMenuOpen, setReactionMenuOpen] = useState(false);
  const reactionTimersRef = useRef<Record<number, number>>({});
  const initialInviteCodeRef = useRef<string>(
    typeof location !== 'undefined' ? extractRoomCodeFromLocation(location) : ''
  );
  const hasSavedIdentityOnBootRef = useRef<boolean>(
    typeof localStorage !== 'undefined' && Boolean((localStorage.getItem('ludo_player_name') || '').trim())
  );
  const autoJoinInviteRef = useRef(false);
  const [roomInput, setRoomInput] = useState(initialInviteCodeRef.current);
  /** Which homepage entry sheet is open, if any. An invite link opens join. */
  const [entryMode, setEntryMode] = useState<'create' | 'join' | null>(() =>
    initialInviteCodeRef.current ? 'join' : null
  );
  /** Homepage info sheets: rules, leaderboard, stats, or profile. */
  const [infoSheet, setInfoSheet] = useState<'rules' | 'leaderboard' | 'stats' | 'profile' | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [sessionId, setSessionId] = useState('');
  const [message, setMessage] = useState('');
  const [connected, setConnected] = useState(false);
  /** Measured socket round-trip in ms; null until a probe answers. */
  const [latency, setLatency] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [starting, setStarting] = useState(false);
  const [rematching, setRematching] = useState(false);
  const [lastDice, setLastDice] = useState<number | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [isMuted, setIsMuted] = useState(AudioEngine.isMuted());
  const [musicEnabled, setMusicEnabled] = useState(() => AudioEngine.isMusicEnabled());
  const [winterChimesEnabled, setWinterChimesEnabled] = useState(() => AudioEngine.isWinterChimesEnabled());
  const [turnTimeLeft, setTurnTimeLeft] = useState(15);
  const [activityNotice, setActivityNotice] = useState<string | null>(null);
  const [autoMoveNotice, setAutoMoveNotice] = useState<{
    id: number;
    message: string;
    reason: 'single' | 'timeout';
  } | null>(null);
  const autoMoveNoticeTimerRef = useRef<number | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [elimination, setElimination] = useState<EliminationEvent | null>(null);
  const eliminationTimerRef = useRef<number | null>(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [rulesExpanded, setRulesExpanded] = useState(false);
  const prevLocalMatchStatusRef = useRef<GameState['status'] | null>(null);
  const [activityFeedOpen, setActivityFeedOpen] = useState(false);
  const [hapticEnabled, setHapticEnabled] = useState(() => {
    const saved = localStorage.getItem('ludo_haptic_enabled');
    return saved === null ? true : saved === 'true';
  });
  const [reducedMotion, setReducedMotion] = useState(() => {
    const saved = localStorage.getItem('ludo_reduced_motion');
    if (saved !== null) return saved === 'true';
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [activityLog, setActivityLog] = useState<ActivityItem[]>([]);
  const [sfxVolume, setSfxVolume] = useState(() => AudioEngine.getVolume());
  const [captureHints, setCaptureHints] = useState(
    () => localStorage.getItem('ludo_capture_hints') === 'true'
  );
  const [boardTheme, setBoardTheme] = useState<BoardThemeId>(() =>
    resolveBoardTheme(typeof window !== 'undefined' ? localStorage.getItem('ludo_board_theme') : null).id
  );
  const [pawnSkin, setPawnSkin] = useState<PawnSkinId>(() =>
    resolvePawnSkin(typeof window !== 'undefined' ? localStorage.getItem('ludo_pawn_skin') : null)
  );
  const [boardTilt3D, setBoardTilt3D] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('ludo_board_tilt_3d') === 'true' : false
  );
  const [seasonalEdition, setSeasonalEdition] = useState<SeasonalEditionId>(() =>
    readStoredSeasonalEdition()
  );
  const [matchRibbon, setMatchRibbon] = useState<{
    id: number;
    tone: 'sixes' | 'matchpoint';
    title: string;
    subtitle: string;
  } | null>(null);
  const lastSixNoticeTsRef = useRef(0);
  const matchPointSeatsRef = useRef<Set<number>>(new Set());
  const matchRibbonTimerRef = useRef<number | null>(null);
  const [impactShake, setImpactShake] = useState(false);
  // Names are always shown by default; phones hide the collapse control because
  // the ribbon already stacks into two rows there.
  const [ribbonExpanded, setRibbonExpanded] = useState(true);
  const [reconnectToast, setReconnectToast] = useState(false);
  const [restoringSession, setRestoringSession] = useState(
    () => typeof window !== 'undefined' && !!localStorage.getItem('ludo-room')
  );
  const [turnAnnouncement, setTurnAnnouncement] = useState('');

  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const sessionIdRef = useRef(sessionId);
  sessionIdRef.current = sessionId;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const currentTurnRef = useRef<{ id: number; seat: number; name: string; dice: number } | null>(null);
  const turnSeqRef = useRef(0);
  const warnedTurnRef = useRef<string | null>(null);
  const wasDisconnectedRef = useRef(false);

  // Keep the phone awake for the whole live match; released on finish, hide or unmount.
  useScreenWakeLock(snapshot?.status === 'playing');

  // Global 120 Hz D3Motion spring press & magnetic hover physics across interactive controls.
  useEffect(() => attachD3TactilePhysics(() => reducedMotionRef.current), []);

  // Never let a queued elimination clear timer outlive the screen.
  useEffect(
    () => () => {
      if (eliminationTimerRef.current) window.clearTimeout(eliminationTimerRef.current);
      Object.values(reactionTimersRef.current).forEach((t) => window.clearTimeout(t));
    },
    []
  );

  const canJoin = name.trim().length > 0 && name.trim().length <= 16;

  // Persist player name and avatar locally
  useEffect(() => {
    if (name.trim()) {
      localStorage.setItem('ludo_player_name', name.trim());
    }
  }, [name]);

  useEffect(() => {
    localStorage.setItem('ludo_avatar_id', avatarId);
  }, [avatarId]);

  const refreshProfileAndLeaderboard = useCallback(() => {
    if (socket.connected) {
      socket.emit('get_profile_stats', {}, (res: any) => {
        if (res?.ok) {
          if (res.stats) setMyStats(res.stats);
          if (res.profile) setAccountProfile(res.profile);
          if (res.profile?.accountType) setAccountType(res.profile.accountType);
          if (Array.isArray(res.achievements)) setAchievements(res.achievements);
          if (Array.isArray(res.dailyQuests)) setDailyQuests(res.dailyQuests);
          if (Array.isArray(res.matchHistory)) setMatchHistory(res.matchHistory);
          if ('activeMatch' in res) setActiveMatch(res.activeMatch || null);
        }
      });
      socket.emit('get_leaderboard', { limit: 20 }, (res: any) => {
        if (res?.ok && Array.isArray(res.entries)) setLeaderboard(res.entries);
      });
    } else {
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';
      fetch(`${serverUrl}/api/leaderboard?limit=20`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ok && Array.isArray(data.entries)) setLeaderboard(data.entries);
        })
        .catch(() => { });
    }
  }, []);

  useEffect(() => {
    if (infoSheet === 'leaderboard' || infoSheet === 'stats' || infoSheet === 'profile' || snapshot?.status === 'finished') {
      refreshProfileAndLeaderboard();
    }
  }, [infoSheet, snapshot?.status, refreshProfileAndLeaderboard]);

  const toggleSound = () => {
    const muted = AudioEngine.toggleMute();
    setIsMuted(muted);
  };

  const toggleMusic = () => {
    const enabled = AudioEngine.toggleMusic();
    setMusicEnabled(enabled);
  };

  const toggleWinterChimes = () => {
    const enabled = AudioEngine.toggleWinterChimes();
    setWinterChimesEnabled(enabled);
  };

  const toggleHaptic = () => {
    const next = !hapticEnabled;
    setHapticEnabled(next);
    localStorage.setItem('ludo_haptic_enabled', String(next));
    if (next) triggerHaptic('light');
  };

  const toggleReducedMotion = () => {
    const next = !reducedMotion;
    setReducedMotion(next);
    localStorage.setItem('ludo_reduced_motion', String(next));
  };

  const changeBoardTheme = (theme: BoardThemeId) => {
    const resolved = resolveBoardTheme(theme).id;
    setBoardTheme(resolved);
    localStorage.setItem('ludo_board_theme', resolved);
  };

  const changePawnSkin = (skin: PawnSkinId) => {
    const resolved = resolvePawnSkin(skin);
    setPawnSkin(resolved);
    localStorage.setItem('ludo_pawn_skin', resolved);
  };

  const toggleBoardTilt3D = () => {
    const next = !boardTilt3D;
    setBoardTilt3D(next);
    localStorage.setItem('ludo_board_tilt_3d', String(next));
  };

  const changeSeasonalEdition = (next: SeasonalEditionId) => {
    const resolved = resolveSeasonalEdition(next);
    setSeasonalEdition(resolved);
    persistSeasonalEdition(resolved);
  };

  useEffect(() => {
    if (!snapshot || snapshot.status !== 'playing') {
      setMatchRibbon(null);
      matchPointSeatsRef.current.clear();
      lastSixNoticeTsRef.current = 0;
      return;
    }

    const pushRibbon = (tone: 'sixes' | 'matchpoint', title: string, subtitle: string) => {
      if (matchRibbonTimerRef.current) window.clearTimeout(matchRibbonTimerRef.current);
      setMatchRibbon({ id: Date.now(), tone, title, subtitle });
      matchRibbonTimerRef.current = window.setTimeout(() => setMatchRibbon(null), 2600);
    };

    const notice = snapshot.lastNotice;
    if (notice?.type === 'three_sixes' && notice.timestamp && notice.timestamp !== lastSixNoticeTsRef.current) {
      lastSixNoticeTsRef.current = notice.timestamp;
      const actorName = snapshot.players.find((p) => p.seat === notice.seat)?.name || 'Player';
      pushRibbon('sixes', '🎲 TRIPLE SIX FORFEIT!', `${actorName} rolled three 6s in a row`);
      return;
    }

    for (const p of snapshot.players) {
      const homeCount = (snapshot.tokens[p.seat] || []).filter((t) => t.kind === 'home' && t.progress >= 6).length;
      if (homeCount === 3 && !matchPointSeatsRef.current.has(p.seat)) {
        matchPointSeatsRef.current.add(p.seat);
        pushRibbon('matchpoint', '👑 MATCH POINT!', `${p.name} needs 1 more pawn for victory`);
        break;
      }
    }
  }, [snapshot]);

  useEffect(() => {
    if (!elimination || reducedMotion) {
      setImpactShake(false);
      return;
    }
    setImpactShake(true);
    const id = window.setTimeout(() => setImpactShake(false), 260);
    return () => window.clearTimeout(id);
  }, [elimination, reducedMotion]);

  /**
   * Adds one timeline entry. Movement/capture events inherit the current roll so the
   * feed can group a real turn together; no turn is invented for independent events.
   */
  const addActivityItem = (item: Omit<ActivityItem, 'id' | 'time'>) => {
    const turn = currentTurnRef.current;
    const inheritsTurn =
      turn &&
      (item.type === 'deploy' ||
        item.type === 'move' ||
        item.type === 'capture' ||
        item.type === 'home' ||
        item.type === 'finish' ||
        item.type === 'bonus');
    setActivityLog((prev) => [
      {
        ...item,
        playerName: item.playerName ?? turn?.name,
        turnId: item.turnId ?? (inheritsTurn ? turn!.id : undefined),
        dice: item.dice ?? (inheritsTurn ? turn!.dice : undefined),
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: Date.now(),
      },
      ...prev.slice(0, 49),
    ]);
  };

  const toggleCaptureHints = () => {
    const next = !captureHints;
    setCaptureHints(next);
    localStorage.setItem('ludo_capture_hints', String(next));
    triggerHaptic('light');
  };

  const changeVolume = (volume: number) => {
    setSfxVolume(volume);
    AudioEngine.setVolume(volume);
  };

  // Never leave the restore skeleton up indefinitely if the socket stays silent
  useEffect(() => {
    if (!restoringSession) return;
    const timeout = window.setTimeout(() => setRestoringSession(false), 4500);
    return () => window.clearTimeout(timeout);
  }, [restoringSession]);

  // Synchronized server-authoritative turn timer countdown. The deadline comes from
  // the server and is paired with the snapshot's server clock, so device clock skew
  // cannot shift the countdown. If the timer reaches zero while the page was
  // suspended past the server's timeout, ask for the authoritative turn instead of
  // sitting at 0s.
  useEffect(() => {
    if (snapshot?.status !== 'playing') {
      setTurnTimeLeft(0);
      return;
    }

    const clockSkewMs = typeof snapshot.serverNow === 'number' ? snapshot.serverNow - Date.now() : 0;
    let lastResyncAt = 0;

    const updateCountdown = () => {
      if (snapshot.blitzEndsAt && localMatchState && localMatchState.status === 'playing') {
        const blitzRemMs = snapshot.blitzEndsAt - (Date.now() + clockSkewMs);
        if (blitzRemMs <= 0) {
          const finished = finishBlitzGame(localMatchState, Date.now());
          setLocalMatchState(finished);
          setSnapshot((prev) => (prev ? { ...toLocalSnapshot(finished, prev.roomCode), matchStats: prev.matchStats } : prev));
          return;
        }
      }

      if (typeof snapshot.turnExpiresAt !== 'number') {
        setTurnTimeLeft(0);
        return;
      }
      const remainingMs = snapshot.turnExpiresAt - (Date.now() + clockSkewMs);
      setTurnTimeLeft(Math.max(0, Math.ceil(remainingMs / 1000)));
      if (!localMatchState && remainingMs <= 0 && socket.connected && Date.now() - lastResyncAt > 1500) {
        lastResyncAt = Date.now();
        socket.emit('request_game_state', snapshot.roomCode);
      } else if (localMatchState && remainingMs <= 0 && localMatchState.status === 'playing') {
        // Local timeout auto-play/forfeit so Blitz and timed Pass & Play advance smoothly
        let next = localMatchState;
        if (next.dice !== null) {
          const legalNow = legalTokens(next, next.currentPlayer, next.dice);
          if (legalNow.length > 0) {
            const pick = legalNow[Math.floor(Math.random() * legalNow.length)];
            next = engineMoveToken(next, next.currentPlayer, pick, next.dice, Date.now()).state;
          } else {
            next = forfeitTurn(next, undefined, Date.now());
          }
        } else {
          next = forfeitTurn(next, undefined, Date.now());
        }
        setLocalMatchState(next);
        setSnapshot((prev) => (prev ? { ...toLocalSnapshot(next, prev.roomCode), matchStats: prev.matchStats } : prev));
      }
    };

    updateCountdown();
    const interval = window.setInterval(updateCountdown, 250);
    return () => window.clearInterval(interval);
  }, [
    snapshot?.status,
    snapshot?.turnExpiresAt,
    snapshot?.blitzEndsAt,
    snapshot?.serverNow,
    snapshot?.currentPlayer,
    snapshot?.version,
    snapshot?.roomCode,
    localMatchState,
  ]);

  // Locked phones suspend timers and sockets, so on return pull the authoritative
  // snapshot: the countdown, current turn and dice state must never be stale.
  useEffect(() => {
    const resync = () => {
      if (document.visibilityState !== 'visible') return;
      const roomCode = snapshotRef.current?.roomCode;
      if (!roomCode || !socket.connected) return;
      socket.emit('request_game_state', roomCode, (res: any) => {
        if (!res?.ok || !res.state) return;
        setSnapshot((prev) => (prev && res.state.version < prev.version ? prev : res.state));
      });
    };

    document.addEventListener('visibilitychange', resync);
    window.addEventListener('online', resync);
    window.addEventListener('pageshow', resync);
    return () => {
      document.removeEventListener('visibilitychange', resync);
      window.removeEventListener('online', resync);
      window.removeEventListener('pageshow', resync);
    };
  }, []);

  // Synchronize lastDice with snapshot whenever a dice roll occurs or is reported in state/notice
  useEffect(() => {
    if (snapshot?.dice !== null && snapshot?.dice !== undefined) {
      setLastDice(snapshot.dice);
    } else if (snapshot?.lastNotice && typeof (snapshot.lastNotice as any).dice === 'number') {
      setLastDice((snapshot.lastNotice as any).dice);
    }
  }, [snapshot?.dice, snapshot?.lastNotice]);

  // Clear stale swap selection if host status, lobby phase, or selected seat occupant changes
  useEffect(() => {
    if (swapSourceSeat === null) return;
    if (
      !snapshot ||
      snapshot.status !== 'lobby' ||
      snapshot.host !== sessionId ||
      !snapshot.players.some((p) => p.seat === swapSourceSeat)
    ) {
      setSwapSourceSeat(null);
    }
  }, [swapSourceSeat, snapshot, sessionId]);

  useEffect(() => {
    const onSession = (data: {
      sessionToken: string;
      playerId: string;
      name?: string;
      avatarId?: string;
      stats?: PlayerStatsRecord;
    }) => {
      localStorage.setItem('ludo-session', data.sessionToken);
      setSessionId(data.playerId);
      if (data.stats) setMyStats(data.stats);
      const savedAvatar = localStorage.getItem('ludo_avatar_id');
      if (!savedAvatar && data.avatarId) {
        setAvatarId(resolveAvatarId(data.avatarId));
      }
    };
    const onTableReaction = (data: TableReaction) => {
      if (data.isSpectator || data.seat < 0) {
        const specText = `${data.emoji} ${data.playerName}: ${data.label}`;
        setActivityNotice(specText);
        window.setTimeout(() => setActivityNotice((cur) => (cur === specText ? null : cur)), 2600);
        return;
      }
      setSeatReactions((prev) => ({ ...prev, [data.seat]: data }));
      if (reactionTimersRef.current[data.seat]) {
        window.clearTimeout(reactionTimersRef.current[data.seat]);
      }
      reactionTimersRef.current[data.seat] = window.setTimeout(() => {
        setSeatReactions((prev) =>
          prev[data.seat]?.id === data.id ? { ...prev, [data.seat]: undefined } : prev
        );
      }, 2600);
    };
    const onState = (data: Snapshot) => {
      setRestoringSession(false);
      setEntryMode(null);
      setInfoSheet(null);
      setSnapshot((prev) => {
        if (prev && data.version < prev.version) return prev;
        if (prev && data.version > prev.version + 1 && prev.roomCode) {
          socket.emit('request_game_state', prev.roomCode);
        }
        return data;
      });
      setRolling(false);
      setIsMoving(false);
    };
    const showAutoNotice = (messageText: string, reason: 'single' | 'timeout') => {
      if (autoMoveNoticeTimerRef.current) {
        window.clearTimeout(autoMoveNoticeTimerRef.current);
      }
      setAutoMoveNotice({ id: Date.now() + Math.random(), message: messageText, reason });
      setActivityNotice(messageText);
      autoMoveNoticeTimerRef.current = window.setTimeout(() => {
        setAutoMoveNotice(null);
        setActivityNotice((cur) => (cur === messageText ? null : cur));
        autoMoveNoticeTimerRef.current = null;
      }, 3300);
    };

    const onDiceRolled = (data: {
      seat: number;
      playerName: string;
      value: number;
      hasLegalMoves: boolean;
      legalCount?: number;
      autoMoved?: boolean;
      isExtraTurn: boolean;
    }) => {
      setRolling(true);
      AudioEngine.playDiceRoll();
      setLastDice(data.value);

      const pColor = snapshotRef.current?.players.find((p) => p.seat === data.seat)?.color;
      turnSeqRef.current += 1;
      currentTurnRef.current = {
        id: turnSeqRef.current,
        seat: data.seat,
        name: data.playerName,
        dice: data.value,
      };
      const hasBonusRoll = data.value === 6 && data.hasLegalMoves;
      addActivityItem({
        type: hasBonusRoll ? 'bonus' : 'dice',
        icon: hasBonusRoll ? '🎉' : '🎲',
        message: hasBonusRoll
          ? `${data.playerName} rolled a 6! (Bonus roll awarded)`
          : !data.hasLegalMoves
            ? `${data.playerName} rolled a ${data.value} (No legal moves)`
            : `${data.playerName} rolled a ${data.value}`,
        seat: data.seat,
        color: pColor,
        playerName: data.playerName,
        turnId: turnSeqRef.current,
        dice: data.value,
      });

      window.setTimeout(() => {
        setRolling(false);
        if (hasBonusRoll) {
          AudioEngine.playSix();
          triggerHaptic('success');
        }

        if (data.autoMoved) return;

        const currentSnap = snapshotRef.current;
        const mySeat = currentSnap?.players.find((p) => p.id === sessionIdRef.current)?.seat ?? -1;
        const isMe = mySeat >= 0 && data.seat === mySeat;
        let noticeText = '';
        if (isMe) {
          if (hasBonusRoll) {
            noticeText = '🎉 YOU ROLLED A 6! Bonus roll awarded — Select a glowing pawn.';
          } else if (data.hasLegalMoves) {
            noticeText = `🎲 YOU ROLLED A ${data.value}! Tap a glowing pawn on the board.`;
          } else {
            noticeText = `⚠️ YOU ROLLED A ${data.value} with no legal moves. Passing turn…`;
          }
        } else {
          if (hasBonusRoll) {
            noticeText = `🎉 ${data.playerName} rolled a 6! (Bonus roll awarded)`;
          } else if (data.hasLegalMoves) {
            noticeText = `🎲 ${data.playerName} rolled a ${data.value}.`;
          } else {
            noticeText = `⚠️ ${data.playerName} rolled a ${data.value} with no legal moves. Passing turn…`;
          }
        }
        setActivityNotice(noticeText);
        setTimeout(() => {
          setActivityNotice((cur) => (cur === noticeText ? null : cur));
        }, 3500);
      }, 450);
    };
    const onTokenMoved = (data: {
      seat: number;
      playerName: string;
      token: number;
      captured: boolean;
      capturedSeat?: number;
      captureTag?: CaptureTag;
      winner: boolean;
      finished: boolean;
      pawnReachedHome: boolean;
      rank?: number;
      auto?: boolean;
      autoReason?: 'single' | 'timeout';
    }) => {
      const pColor = snapshotRef.current?.players.find((p) => p.seat === data.seat)?.color;
      const isAutoSingle = Boolean(data.auto && data.autoReason === 'single');
      const isAutoTimeout = Boolean(data.auto && data.autoReason === 'timeout');

      if (isAutoSingle) {
        showAutoNotice('Only one legal move — moving automatically.', 'single');
      }

      if (data.captured) {
        AudioEngine.playCapture();
        triggerHaptic('heavy');
        const victim =
          typeof data.capturedSeat === 'number'
            ? snapshotRef.current?.players.find((p) => p.seat === data.capturedSeat)
            : undefined;
        const fallbackVictim = snapshotRef.current?.players.find((p) => p.seat !== data.seat);
        setElimination({
          id: Date.now() + Math.random(),
          attackerColor: pColor || 'red',
          victimColor: victim?.color || fallbackVictim?.color || 'blue',
          victimName: victim?.name,
          captureTag: data.captureTag,
        });
        if (eliminationTimerRef.current) window.clearTimeout(eliminationTimerRef.current);
        eliminationTimerRef.current = window.setTimeout(() => setElimination(null), 2300);
        const tagPrefix =
          data.captureTag === 'revenge'
            ? 'REVENGE! '
            : data.captureTag === 'bounty'
              ? 'LEADER BOUNTY! '
              : '';
        addActivityItem({
          type: 'capture',
          icon: data.captureTag === 'bounty' ? '👑' : '⚔️',
          message: isAutoSingle
            ? `${tagPrefix}${data.playerName} captured ${victim?.name || 'an opponent'}'s pawn automatically (only one legal move)!`
            : `${tagPrefix}${data.playerName} captured ${victim?.name || 'an opponent'}'s pawn! (Bonus turn)`,
          seat: data.seat,
          color: pColor,
        });
      } else if (data.winner || data.finished) {
        AudioEngine.playWin();
        triggerHaptic('success');
        addActivityItem({
          type: 'finish',
          icon: '🏆',
          message: `${data.playerName} finished all 4 pawns (Rank #${data.rank || 1})!`,
          seat: data.seat,
          color: pColor,
        });
      } else if (data.pawnReachedHome) {
        AudioEngine.playHome();
        triggerHaptic('success');
        addActivityItem({
          type: 'home',
          icon: '🎯',
          message: isAutoSingle
            ? `${data.playerName}'s pawn entered home automatically (only one legal move)!`
            : `${data.playerName}'s pawn entered home goal!`,
          seat: data.seat,
          color: pColor,
        });
      } else {
        const prevTokens = snapshotRef.current?.tokens;
        const wasInYard = prevTokens && prevTokens[data.seat]?.[data.token]?.kind === 'base';
        AudioEngine.playMove();
        if (isAutoSingle) {
          addActivityItem({
            type: wasInYard ? 'deploy' : 'move',
            icon: '⚡',
            message: `${data.playerName}: Only one legal move — moving automatically.`,
            seat: data.seat,
            color: pColor,
          });
        } else if (!isAutoTimeout) {
          if (wasInYard) {
            addActivityItem({
              type: 'deploy',
              icon: '🚀',
              message: `${data.playerName} deployed pawn to start.`,
              seat: data.seat,
              color: pColor,
            });
          } else {
            addActivityItem({
              type: 'move',
              icon: '♟️',
              message: `${data.playerName} moved pawn.`,
              seat: data.seat,
              color: pColor,
            });
          }
        }
      }
    };
    const onTimeout = (data: any) => {
      AudioEngine.playTimeout();
      const name = data.timedOutPlayer || 'Player';
      const autoMoved = Boolean(data.autoMoved);
      if (autoMoved) {
        showAutoNotice("Time's up! A random legal move was selected.", 'timeout');
      } else {
        const notice = `⏰ ${name} timed out! Turn forfeited.`;
        setActivityNotice(notice);
        setTimeout(() => setActivityNotice((cur) => (cur === notice ? null : cur)), 4000);
      }
      addActivityItem({
        type: 'timeout',
        icon: '⏰',
        message: autoMoved
          ? `${name}: Time's up! A random legal move was selected.`
          : `${name} timed out! Turn forfeited.`,
        seat: data.timedOutSeat ?? data.seat,
        playerName: name,
      });
      currentTurnRef.current = null;
    };
    const onPlayerDisconnect = (data: Snapshot) => {
      onState(data);
      addActivityItem({
        type: 'disconnect',
        icon: '📡',
        message: 'A player disconnected (waiting for reconnect).',
      });
    };
    const onPlayerReconnect = (data: Snapshot) => {
      onState(data);
      addActivityItem({
        type: 'reconnect',
        icon: '🟢',
        message: 'A player reconnected to the match.',
      });
    };
    const applyAccountBundle = (data: any) => {
      if (!data || typeof data !== 'object') return;
      if (data.stats) setMyStats(data.stats);
      if (data.profile) {
        setAccountProfile(data.profile);
        if (data.profile.accountType) {
          setAccountType(data.profile.accountType);
          if (data.profile.accountType === 'google') {
            if (data.profile.id) setSessionId(data.profile.id);
            setAuthLoading(false);
          }
        }
        if (data.profile.username && data.profile.username !== 'Guest') {
          setName(data.profile.username);
        }
        if (data.profile.avatarId) {
          setAvatarId(resolveAvatarId(data.profile.avatarId));
        }
      } else if (data.accountType) {
        setAccountType(data.accountType);
      }
      if (Array.isArray(data.achievements)) {
        setAchievements(data.achievements);
      }
      if (Array.isArray(data.dailyQuests)) {
        setDailyQuests(data.dailyQuests);
      }
      if (Array.isArray(data.matchHistory)) {
        setMatchHistory(data.matchHistory);
      }
      if ('activeMatch' in data) {
        const recovered: ActiveMatchInfo | null = data.activeMatch || null;
        setActiveMatch(recovered);
        if (
          recovered &&
          recovered.status === 'playing' &&
          !snapshotRef.current &&
          !localStorage.getItem('ludo-room') &&
          socket.connected
        ) {
          localStorage.setItem('ludo-room', recovered.roomCode);
          socket.emit('request_game_state', recovered.roomCode, (res: any) => {
            setRestoringSession(false);
            if (res?.ok && res.state) {
              setSnapshot(res.state);
            }
          });
        }
      }
      if (data.linkConflict && (data.linkConflict.status === 'conflict' || data.linkConflict.requiresDecision)) {
        setLinkConflict(data.linkConflict);
        setAuthLoading(false);
      }
    };

    const syncWithAccessToken = async (
      accessToken: string,
      decision: 'auto' | 'merge_guest' | 'use_account' = 'auto'
    ) => {
      setAuthLoading(true);
      setAuthError(null);
      if (socket.connected) {
        socket.emit('auth_sync', { accessToken, decision }, (res: any) => {
          setAuthLoading(false);
          if (!res?.ok) {
            setAuthError(res?.error || 'Could not verify account session.');
            if (res?.code === 'SESSION_EXPIRED' || res?.code === 'INVALID_TOKEN') {
              (socket.auth as Record<string, unknown>).accessToken = '';
              void signOutSupabase();
              setAuthSession(null);
            }
            return;
          }
          if (res.status === 'conflict' || res.requiresDecision) {
            setLinkConflict({
              status: 'conflict',
              requiresDecision: true,
              profile: res.profile,
              guestProfile: res.guestProfile,
            });
            return;
          }
          setLinkConflict(null);
          applyAccountBundle(res);
        });
        return;
      }

      try {
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';
        const resp = await fetch(`${serverUrl}/api/auth/session`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            sessionToken: localStorage.getItem('ludo-session') || undefined,
            decision,
          }),
        });
        const res = await resp.json();
        setAuthLoading(false);
        if (!resp.ok || !res?.ok) {
          setAuthError(res?.error || 'Could not verify account session.');
          return;
        }
        if (res.status === 'conflict' || res.requiresDecision) {
          setLinkConflict({
            status: 'conflict',
            requiresDecision: true,
            profile: res.profile,
            guestProfile: res.guestProfile,
          });
          return;
        }
        setLinkConflict(null);
        applyAccountBundle(res);
      } catch {
        setAuthLoading(false);
        setAuthError('Unable to reach game server for account sync.');
      }
    };

    const handleSession = (data: any) => {
      onSession(data);
      if (data?.sessionToken) {
        (socket.auth as Record<string, unknown>).sessionToken = data.sessionToken;
      }
      applyAccountBundle(data);
    };

    const onAuthError = (err: { code?: string; message?: string }) => {
      setAuthLoading(false);
      setAuthError(err?.message || 'Your session has expired. Please sign in again or continue as Guest.');
      if (err?.code === 'SESSION_EXPIRED' || err?.code === 'INVALID_TOKEN') {
        (socket.auth as Record<string, unknown>).accessToken = '';
        void signOutSupabase();
        setAuthSession(null);
      }
    };

    const onConnect = () => {
      setConnected(true);
      setMessage('');
      if (wasDisconnectedRef.current) {
        wasDisconnectedRef.current = false;
        setReconnectToast(true);
        window.setTimeout(() => setReconnectToast(false), 1600);
      }
      const savedRoom = localStorage.getItem('ludo-room');
      if (savedRoom) {
        socket.emit('request_game_state', savedRoom, (res: any) => {
          setRestoringSession(false);
          if (res?.ok && res.state) {
            setSnapshot(res.state);
          } else if (res && !res.ok) {
            localStorage.removeItem('ludo-room');
          }
        });
      } else {
        setRestoringSession(false);
      }
    };
    const onDisconnect = () => {
      wasDisconnectedRef.current = true;
      setConnected(false);
      setRolling(false);
      setIsMoving(false);
    };
    const onConnectError = () => {
      setConnected(false);
      setMessage('Connecting to game server…');
    };

    const onQueueStatus = (data: any) => {
      if (!data?.queued) {
        setQueueState(null);
      } else {
        setQueueState(data);
      }
    };
    const onPublicMatchFound = (data: any) => {
      setQueueState(null);
      setQuickMatchSheetOpen(false);
      setEntryMode(null);
      setInfoSheet(null);
      setIsSpectating(false);
      setSwapSourceSeat(null);
      setKickedNotice(null);
      if (data?.roomCode) localStorage.setItem('ludo-room', data.roomCode);
      if (data?.state) setSnapshot(data.state);
      setMessage('');
    };

    const onKickedFromRoom = (data: { roomCode?: string; reason?: string }) => {
      localStorage.removeItem('ludo-room');
      setShareModalOpen(false);
      setSettingsModalOpen(false);
      setActivityFeedOpen(false);
      setSnapshot(null);
      setActiveMatch(null);
      setSwapSourceSeat(null);
      setRolling(false);
      setIsMoving(false);
      setKickedNotice(data?.reason || 'You were removed from the lobby by the host.');
    };

    socket.on('session', handleSession);
    socket.on('auth_error', onAuthError);
    socket.on('lobby_updated', onState);
    socket.on('room_state', onState);
    socket.on('game_started', onState);
    socket.on('rematch_started', onState);
    socket.on('state', onState);
    socket.on('dice_rolled', onDiceRolled);
    socket.on('token_moved', onTokenMoved);
    socket.on('turn_timeout', onTimeout);
    socket.on('table_reaction', onTableReaction);
    socket.on('player_disconnected', onPlayerDisconnect);
    socket.on('player_reconnected', onPlayerReconnect);
    socket.on('public_queue_status', onQueueStatus);
    socket.on('public_match_found', onPublicMatchFound);
    socket.on('kicked_from_room', onKickedFromRoom);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);

    let lastSyncedAccessToken = '';
    const oauthFeedback = consumeOAuthUrlFeedback();
    if (oauthFeedback) {
      setAuthCancelled(Boolean(oauthFeedback.cancelled));
      setAuthError(oauthFeedback.error || null);
      setAuthLoading(false);
    }

    (socket.auth as Record<string, unknown>).sessionToken = localStorage.getItem('ludo-session') || '';

    let authSubscription: { unsubscribe: () => void } | null = null;
    if (!supabase) {
      if (!socket.connected) {
        socket.connect();
      }
    } else {
      const hasOAuthHash =
        typeof window !== 'undefined' &&
        (window.location.hash.includes('access_token=') || window.location.search.includes('code='));
      if (hasOAuthHash) {
        setAuthLoading(true);
      }

      supabase.auth
        .getSession()
        .then(({ data, error }) => {
          if (error) {
            setAuthLoading(false);
            setAuthError(error.message || 'Session restoration failed.');
          } else if (data?.session?.access_token) {
            lastSyncedAccessToken = data.session.access_token;
            setAuthSession(data.session);
            (socket.auth as Record<string, unknown>).accessToken = data.session.access_token;
            setAuthLoading(false);
            if (socket.connected) {
              void syncWithAccessToken(data.session.access_token, 'auto');
            }
          } else {
            setAuthLoading(false);
          }
          if (!socket.connected) {
            socket.connect();
          }
        })
        .catch(() => {
          setAuthLoading(false);
          if (!socket.connected) socket.connect();
        });

      const sub = supabase.auth.onAuthStateChange((event, nextSession) => {
        if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && nextSession?.access_token) {
          setAuthSession(nextSession);
          (socket.auth as Record<string, unknown>).accessToken = nextSession.access_token;
          setAuthCancelled(false);
          setAuthError(null);
          if (nextSession.access_token !== lastSyncedAccessToken) {
            lastSyncedAccessToken = nextSession.access_token;
            void syncWithAccessToken(nextSession.access_token, 'auto');
          }
        } else if (event === 'SIGNED_OUT') {
          lastSyncedAccessToken = '';
          (socket.auth as Record<string, unknown>).accessToken = '';
          setAuthSession(null);
        }
      });
      authSubscription = sub.data.subscription;
    }

    if (typeof window !== 'undefined') {
      (window as any).__SET_MOCK_SNAPSHOT__ = (s: Snapshot & { __mockElimination?: EliminationEvent | null }) => {
        setSessionId(s.players[0]?.id || 'p1');
        if ('__mockElimination' in s) {
          setElimination(s.__mockElimination ?? null);
        } else {
          setElimination(null);
        }
        setSnapshot(s);
      };
      (window as any).__GET_SNAPSHOT__ = () => snapshotRef.current;
      (window as any).__SOCKET__ = socket;
    }
    return () => {
      authSubscription?.unsubscribe();
      socket.off('session', handleSession);
      socket.off('auth_error', onAuthError);
      socket.off('lobby_updated', onState);
      socket.off('room_state', onState);
      socket.off('game_started', onState);
      socket.off('rematch_started', onState);
      socket.off('state', onState);
      socket.off('dice_rolled', onDiceRolled);
      socket.off('token_moved', onTokenMoved);
      socket.off('turn_timeout', onTimeout);
      socket.off('table_reaction', onTableReaction);
      socket.off('player_disconnected', onPlayerDisconnect);
      socket.off('player_reconnected', onPlayerReconnect);
      socket.off('public_queue_status', onQueueStatus);
      socket.off('public_match_found', onPublicMatchFound);
      socket.off('kicked_from_room', onKickedFromRoom);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
    };
  }, []);

  // Socket.IO's own ping is server-driven and 25 s apart, so the room bar times a
  // one-field ack instead and refreshes it while a table is open. No answer means
  // the readout shows a dash rather than a plausible-looking guess.
  const inRoom = snapshot !== null;
  useEffect(() => {
    if (!connected || !inRoom) {
      setLatency(null);
      return;
    }
    let cancelled = false;
    let nextProbe: number | null = null;
    const probe = () => {
      if (cancelled) return;
      if (!socket.connected) {
        setLatency(null);
        nextProbe = window.setTimeout(probe, LATENCY_PROBE_MS);
        return;
      }
      const startedAt = performance.now();
      socket.timeout(LATENCY_TIMEOUT_MS).emit('latency_probe', {}, (error: Error | null) => {
        if (cancelled) return;
        setLatency(error ? null : Math.round(performance.now() - startedAt));
        nextProbe = window.setTimeout(probe, LATENCY_PROBE_MS);
      });
    };
    probe();
    return () => {
      cancelled = true;
      if (nextProbe !== null) window.clearTimeout(nextProbe);
    };
  }, [connected, inRoom]);

  const connect = () => {
    if (!socket.connected) socket.connect();
  };

  const openEntry = (mode: 'create' | 'join') => {
    triggerHaptic('light');
    setMessage('');
    setSpectatePromptCode(null);
    if (mode === 'create') setCreateFlowMode('online');
    setEntryMode(mode);
  };

  const toLocalSnapshot = (gs: GameState, code = 'LOCAL1'): Snapshot => ({
    ...gs,
    lastNotice: gs.lastNotice ?? undefined,
    tokens: gs.tokens.map((row) =>
      row.map((t) => ({ kind: t.kind, progress: 'progress' in t ? t.progress : 0 }))
    ),
    roomCode: code,
    host: gs.players[0]?.id || 'local_0',
    turnExpiresAt: gs.turnExpiresAt ?? null,
    serverNow: Date.now(),
    matchStats: snapshotRef.current?.matchStats ?? { startedAt: Date.now(), rolls: 0, captures: 0, safeMoves: 0 },
    rematchReadyIds: gs.players.map((p) => p.id),
  });

  const applyLocalTurnAudioAndEffects = (
    prev: GameState,
    _next: GameState,
    outcome?: { captured?: boolean; capturedSeat?: PlayerIndex; captureTag?: CaptureTag; pawnReachedHome?: boolean; finished?: boolean; winner?: boolean }
  ) => {
    if (outcome?.captured) {
      AudioEngine.playCapture();
      triggerHaptic('heavy');
      const attacker = prev.players.find((p) => p.seat === prev.currentPlayer);
      const victim =
        typeof outcome.capturedSeat === 'number'
          ? prev.players.find((p) => p.seat === outcome.capturedSeat)
          : prev.players.find((p) => p.seat !== prev.currentPlayer);
      setElimination({
        id: Date.now() + Math.random(),
        attackerColor: attacker?.color || 'red',
        victimColor: victim?.color || 'blue',
        victimName: victim?.name,
        captureTag: outcome.captureTag,
      });
      if (eliminationTimerRef.current) window.clearTimeout(eliminationTimerRef.current);
      eliminationTimerRef.current = window.setTimeout(() => setElimination(null), 2100);
    } else if (outcome?.winner || outcome?.finished) {
      AudioEngine.playWin();
      triggerHaptic('success');
    } else if (outcome?.pawnReachedHome) {
      AudioEngine.playHome();
      triggerHaptic('success');
    } else {
      AudioEngine.playMove();
    }
  };

  const startPassAndPlayMatch = () => {
    const boardSize: BoardSize =
      selectedGameMode === 'team'
        ? createBoardSize
        : localPassCount <= 4
          ? 4
          : localPassCount <= 6
            ? 6
            : 8;
    const count = selectedGameMode === 'team' ? boardSize : localPassCount;
    const rules = normalizeRules({
      boardSize,
      mode: selectedGameMode,
      ...(selectedGameMode === 'blitz' ? { blitzDurationMs: DEFAULT_BLITZ_DURATION_MS } : {}),
    });
    const players = Array.from({ length: count }, (_, idx) => ({
      id: `local_${idx}`,
      name: (localPassNames[idx] || '').trim() || `Player ${idx + 1}`,
      color: COLORS[idx] ?? 'red',
      seat: idx as PlayerIndex,
      isBot: localPassBots[idx],
      botDifficulty: lobbyBotDifficulty,
      avatarId: AVATAR_OPTIONS[idx % AVATAR_OPTIONS.length]?.id || 'raja',
      connected: true,
    }));
    const started = startGame(initialState(players, 0, DEFAULT_TURN_DURATION_MS, rules), Date.now());
    setIsSpectating(false);
    setQuickMatchSheetOpen(false);
    setEntryMode(null);
    setInfoSheet(null);
    setLocalUndoStack([]);
    setLocalMatchState(started);
    setSessionId(players[0].id);
    setSnapshot(toLocalSnapshot(started));
    setMessage('');
  };

  const undoLocalMove = () => {
    if (!localMatchState || localUndoStack.length === 0) return;
    const prev = localUndoStack[localUndoStack.length - 1];
    setLocalUndoStack((stack) => stack.slice(0, -1));
    const refreshed: GameState = {
      ...prev,
      turnExpiresAt: Date.now() + (prev.turnDurationMs || DEFAULT_TURN_DURATION_MS),
    };
    setLocalMatchState(refreshed);
    setSnapshot(toLocalSnapshot(refreshed));
    setRolling(false);
    setIsMoving(false);
    triggerHaptic('light');
    setMessage('Undid last move.');
    window.setTimeout(() => setMessage((m) => (m === 'Undid last move.' ? '' : m)), 1600);
  };

  useEffect(() => {
    if (!localMatchState || localMatchState.status !== 'playing') return;
    const active = localMatchState.players.find((p) => p.seat === localMatchState.currentPlayer);
    if (!active?.isBot) return;

    const timer = window.setTimeout(() => {
      let current = localMatchState;
      if (current.dice === null) {
        const value = shouldTriggerPitySix(current, active.seat) ? 6 : 1 + Math.floor(Math.random() * 6);
        AudioEngine.playDiceRoll();
        setLastDice(value);
        current = engineRoll(current, active.seat, value, Date.now());
        setLocalMatchState(current);
        setSnapshot((prevSnap) => (prevSnap ? { ...toLocalSnapshot(current), matchStats: prevSnap.matchStats } : toLocalSnapshot(current)));
        return;
      }
      const chosen = chooseBotMove(current, active.seat, current.dice, active.botDifficulty ?? lobbyBotDifficulty);
      if (chosen !== null) {
        const res = engineMoveToken(current, active.seat, chosen, current.dice, Date.now());
        applyLocalTurnAudioAndEffects(current, res.state, res);
        setLocalMatchState(res.state);
        setSnapshot((prevSnap) => (prevSnap ? { ...toLocalSnapshot(res.state), matchStats: prevSnap.matchStats } : toLocalSnapshot(res.state)));
      } else {
        const next = forfeitTurn(current, undefined, Date.now());
        setLocalMatchState(next);
        setSnapshot((prevSnap) => (prevSnap ? { ...toLocalSnapshot(next), matchStats: prevSnap.matchStats } : toLocalSnapshot(next)));
      }
    }, 520);
    return () => window.clearTimeout(timer);
  }, [localMatchState, lobbyBotDifficulty]);

  const joinPublicQueue = (mode: GameMode = selectedGameMode, count: 2 | 4 | 6 | 8 = arenaSize) => {
    if (isCreating) return;
    const displayName = name.trim() || 'Jarvis';
    setIsSpectating(false);
    setLocalMatchState(null);
    setQuickMatchSheetOpen(false);
    setEntryMode(null);
    setMessage('');
    connect();
    const targetPlayerCount = mode === 'team' ? (count >= 6 ? count : 4) : count;
    socket.emit(
      'join_public_queue',
      { mode, playerCount: targetPlayerCount, name: displayName, avatarId },
      (res: any) => {
        if (!res?.ok) {
          setMessage(res?.error || 'Could not join public queue.');
          return;
        }
        if (res.queued) {
          setQueueState(res);
        } else if (res.roomCode && res.state) {
          localStorage.setItem('ludo-room', res.roomCode);
          setQueueState(null);
          setSnapshot(res.state);
        }
      }
    );
  };

  const cancelPublicQueue = () => {
    setQueueState(null);
    if (socket.connected) socket.emit('leave_public_queue', {});
  };

  const fillQueueWithBotsNow = () => {
    if (!socket.connected) return;
    socket.emit('match_now_with_bots', {}, (res: any) => {
      setQueueState(null);
      if (res?.ok && res.state) {
        localStorage.setItem('ludo-room', res.roomCode);
        setSnapshot(res.state);
      } else if (res?.error) {
        setMessage(res.error);
      }
    });
  };

  const create = () => {
    if (createFlowMode === 'passplay') {
      startPassAndPlayMatch();
      return;
    }
    if (createFlowMode === 'arena') {
      joinPublicQueue(selectedGameMode, arenaSize);
      return;
    }
    if (isCreating) return;
    if (!canJoin) {
      setMessage('Please enter a display name (1–16 characters).');
      return;
    }
    setIsSpectating(false);
    setLocalMatchState(null);
    setIsCreating(true);
    setMessage('Creating private room…');
    connect();

    const timeout = window.setTimeout(() => {
      setIsCreating(false);
      setMessage('Connecting to server… Please try again in a moment');
    }, 10000);

    const rules =
      selectedGameMode !== 'classic' || createBoardSize !== 4
        ? normalizeRules({ boardSize: createBoardSize, mode: selectedGameMode })
        : undefined;
    socket.emit('create_room', { name: name.trim(), avatarId, ...(rules ? { rules } : {}) }, (result: any) => {
      clearTimeout(timeout);
      setIsCreating(false);
      if (!result?.ok) {
        setMessage(result?.error || 'Failed to create room. Please try again.');
        return;
      }
      localStorage.setItem('ludo-room', result.roomCode);
      setEntryMode(null);
      setInfoSheet(null);
      setSnapshot(result.state);
      setMessage('Room created. Invite friends to join.');
    });
  };

  const startSoloMatch = (
    modeOverride?: GameMode,
    difficultyOverride?: BotDifficulty,
    boardSizeOverride?: BoardSize
  ) => {
    if (isCreating) return;
    const displayName = name.trim() || 'Jarvis';
    const mode = modeOverride ?? 'classic';
    const difficulty = difficultyOverride ?? lobbyBotDifficulty;
    const boardSize = boardSizeOverride ?? createBoardSize;
    setIsSpectating(false);
    setLocalMatchState(null);
    setQuickMatchSheetOpen(false);
    setIsCreating(true);
    setMessage('Starting Solo vs Chakra AI…');
    connect();

    const timeout = window.setTimeout(() => {
      setIsCreating(false);
      setMessage('Connecting to server… Please try again in a moment');
    }, 10000);

    const rules =
      mode !== 'classic' || boardSize !== 4 ? normalizeRules({ boardSize, mode }) : undefined;
    socket.emit(
      'create_solo_room',
      {
        name: displayName,
        avatarId,
        botCount: boardSize - 1,
        botDifficulty: difficulty,
        ...(rules ? { rules } : {}),
      },
      (result: any) => {
        clearTimeout(timeout);
        setIsCreating(false);
        if (!result?.ok) {
          setMessage(result?.error || 'Could not start AI match.');
          return;
        }
        localStorage.setItem('ludo-room', result.roomCode);
        setEntryMode(null);
        setInfoSheet(null);
        setSnapshot(result.state);
        setMessage('');
      }
    );
  };

  const saveProfile = (nextName = name.trim(), nextAvatar = avatarId) => {
    if (socket.connected) {
      socket.emit('update_profile', { name: nextName || 'Jarvis', avatarId: nextAvatar }, (res: any) => {
        if (res?.ok) {
          if (res.profile?.stats) setMyStats(res.profile.stats);
          if (res.profile?.account) setAccountProfile(res.profile.account);
        }
      });
    } else if (authSession?.access_token) {
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';
      fetch(`${serverUrl}/api/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authSession.access_token}`,
        },
        body: JSON.stringify({ username: nextName || 'Jarvis', avatarId: nextAvatar }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ok) {
            if (data.stats) setMyStats(data.stats);
            if (data.profile) setAccountProfile(data.profile);
          }
        })
        .catch(() => { });
    }
  };

  const handleGoogleSignIn = async () => {
    triggerHaptic('light');
    setAuthError(null);
    setAuthCancelled(false);
    setAuthLoading(true);
    const res = await signInWithGoogleOAuth();
    if (!res.ok) {
      setAuthLoading(false);
      setAuthCancelled(Boolean(res.cancelled));
      setAuthError(res.error || 'Could not start Google sign-in.');
    }
  };

  const handleResolveAccountLink = (decision: 'merge_guest' | 'use_account') => {
    const token = authSession?.access_token || ((socket.auth as Record<string, unknown>).accessToken as string) || '';
    if (!token) {
      setLinkError('Missing authenticated session token. Please sign in again.');
      return;
    }
    setLinkBusy(true);
    setLinkError(null);

    const finalize = (data: any) => {
      setLinkBusy(false);
      if (!data?.ok) {
        setLinkError(data?.error || 'Could not complete account linking.');
        return;
      }
      setLinkConflict(null);
      if (data.stats) setMyStats(data.stats);
      if (data.profile) {
        setAccountProfile(data.profile);
        setAccountType('google');
        if (data.profile.id) setSessionId(data.profile.id);
        if (data.profile.username && data.profile.username !== 'Guest') setName(data.profile.username);
        if (data.profile.avatarId) setAvatarId(resolveAvatarId(data.profile.avatarId));
      }
      if (Array.isArray(data.achievements)) setAchievements(data.achievements);
      if (Array.isArray(data.matchHistory)) setMatchHistory(data.matchHistory);
      if ('activeMatch' in data) setActiveMatch(data.activeMatch || null);
    };

    if (socket.connected) {
      socket.emit('resolve_account_link', { accessToken: token, decision }, finalize);
      return;
    }
    const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';
    fetch(`${serverUrl}/api/auth/link-resolve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        sessionToken: localStorage.getItem('ludo-session') || undefined,
        decision,
      }),
    })
      .then((r) => r.json())
      .then(finalize)
      .catch(() => {
        setLinkBusy(false);
        setLinkError('Server unreachable while resolving account link.');
      });
  };

  const handleCancelAccountLink = async () => {
    setLinkConflict(null);
    setLinkError(null);
    setAuthLoading(false);
    (socket.auth as Record<string, unknown>).accessToken = '';
    setAuthSession(null);
    await signOutSupabase();
  };

  const handleLogout = async () => {
    triggerHaptic('light');
    setInfoSheet(null);
    if (snapshot) {
      socket.emit('leave_room', snapshot.roomCode);
      setSnapshot(null);
    }
    await signOutSupabase();
    (socket.auth as Record<string, unknown>).accessToken = '';
    setAuthSession(null);
    setAccountType('guest');
    setAccountProfile(null);
    setAchievements([]);
    setDailyQuests([]);
    setMatchHistory([]);
    setActiveMatch(null);
    setIsSpectating(false);
    setLocalMatchState(null);
    setMyStats(null);
    localStorage.removeItem('ludo-room');
    if (socket.connected) {
      socket.emit('auth_logout', {}, (res: any) => {
        if (res?.sessionToken) {
          localStorage.setItem('ludo-session', res.sessionToken);
          (socket.auth as Record<string, unknown>).sessionToken = res.sessionToken;
        }
        if (res?.playerId) setSessionId(res.playerId);
      });
    } else {
      localStorage.removeItem('ludo-session');
      (socket.auth as Record<string, unknown>).sessionToken = '';
    }
  };

  const resumeRecoveredMatch = (roomCode: string) => {
    if (!roomCode) return;
    localStorage.setItem('ludo-room', roomCode);
    setRestoringSession(true);
    connect();
    socket.emit('request_game_state', roomCode, (res: any) => {
      setRestoringSession(false);
      if (res?.ok && res.state) {
        setSnapshot(res.state);
      } else {
        localStorage.removeItem('ludo-room');
        setActiveMatch(null);
        setMessage(res?.error || 'That match has already ended.');
      }
    });
  };

  const join = () => {
    if (isJoining) return;
    if (!canJoin) {
      setMessage('Please enter your display name.');
      return;
    }
    if (roomInput.trim().length !== 6) {
      setMessage('Please enter a valid 6-character room code.');
      return;
    }
    setSpectatePromptCode(null);
    setIsSpectating(false);
    setLocalMatchState(null);
    setIsJoining(true);
    setMessage('Entering salon table…');
    connect();

    const timeout = window.setTimeout(() => {
      setIsJoining(false);
      setMessage('Connecting to server… Please verify code and try again.');
    }, 10000);

    const codeUpper = roomInput.trim().toUpperCase();
    socket.emit('join_room', { roomCode: codeUpper, name: name.trim(), avatarId }, (result: any) => {
      clearTimeout(timeout);
      setIsJoining(false);
      if (!result?.ok) {
        const errText = String(result?.error || 'Unable to join room. Verify the code.');
        setMessage(errText);
        if (/full|started/i.test(errText)) {
          setSpectatePromptCode(codeUpper);
        }
        return;
      }
      localStorage.setItem('ludo-room', result.roomCode);
      setEntryMode(null);
      setInfoSheet(null);
      setSnapshot(result.state);
      setMessage('Joined the royal salon.');
    });
  };

  const spectateRoom = (code: string) => {
    if (!code || isJoining) return;
    setIsJoining(true);
    connect();
    socket.emit(
      'spectate_room',
      { roomCode: code.trim().toUpperCase(), name: name.trim() || 'Spectator', avatarId },
      (res: any) => {
        setIsJoining(false);
        if (!res?.ok || !res.state) {
          setMessage(res?.error || 'Could not join as spectator.');
          return;
        }
        setSpectatePromptCode(null);
        setIsSpectating(Boolean(res.spectating));
        setEntryMode(null);
        setInfoSheet(null);
        setSnapshot(res.state);
        setMessage('');
      }
    );
  };

  const leave = () => {
    setConfirmExitOpen(false);
    if (localMatchState) {
      prevLocalMatchStatusRef.current = null;
      try {
        localStorage.removeItem(LOCAL_PASSPLAY_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      setLocalMatchState(null);
      setLocalUndoStack([]);
      setShareModalOpen(false);
      setSettingsModalOpen(false);
      setActivityFeedOpen(false);
      setRolling(false);
      setIsMoving(false);
      setSnapshot(null);
      setMessage('');
      return;
    }
    setIsSpectating(false);
    if (snapshot)
      socket.emit('leave_room', snapshot.roomCode, () => {
        localStorage.removeItem('ludo-room');
        setActiveMatch(null);
        setEntryMode(null);
        setInfoSheet(null);
        setShareModalOpen(false);
        setSettingsModalOpen(false);
        setActivityFeedOpen(false);
        setSnapshot(null);
        setMessage('');
        if (typeof window !== 'undefined' && extractRoomCodeFromLocation(window.location)) {
          window.history.replaceState({}, document.title, '/');
        }
      });
  };

  const start = () => {
    if (!snapshot || starting) return;
    setStarting(true);
    setMessage('Starting match…');
    socket.emit(
      'start_game',
      { roomCode: snapshot.roomCode, actionId: `start_${Date.now()}` },
      (result: any) => {
        setStarting(false);
        if (!result) {
          setMessage('No response from server. Check backend connection.');
          return;
        }
        if (!result.ok) {
          setMessage(result.error || 'Server rejected match start');
          if (result.state) setSnapshot(result.state);
        } else {
          setMessage('');
          if (result.state) setSnapshot(result.state);
        }
      }
    );
  };

  const rematch = () => {
    if (!snapshot || rematching) return;
    if (localMatchState) {
      const restarted = startGame(
        initialState(localMatchState.players, localMatchState.version, localMatchState.turnDurationMs, localMatchState.rules),
        Date.now()
      );
      setLocalUndoStack([]);
      setLocalMatchState(restarted);
      setSnapshot(toLocalSnapshot(restarted));
      return;
    }
    setRematching(true);
    setMessage('Starting rematch…');
    socket.emit(
      'request_rematch',
      { roomCode: snapshot.roomCode, actionId: `rematch_${snapshot.version}_${Date.now()}` },
      (result: any) => {
        setRematching(false);
        if (!result) {
          setMessage('No response from server. Check backend connection.');
          return;
        }
        if (!result.ok) {
          setMessage(result.error || 'Server rejected rematch');
          if (result.state) setSnapshot(result.state);
        } else {
          setMessage('');
          if (result.state) setSnapshot(result.state);
        }
      }
    );
  };

  const toggleRematchReady = () => {
    if (!snapshot) return;
    socket.emit('rematch_ready', { roomCode: snapshot.roomCode }, (result: any) => {
      if (result?.state) setSnapshot(result.state);
    });
  };

  const sendReaction = (reactionId: string) => {
    if (!snapshot) return;
    setReactionMenuOpen(false);
    triggerHaptic('light');
    socket.emit('send_reaction', { roomCode: snapshot.roomCode, reactionId });
  };

  const emitLobbyAction = (event: string, payload: Record<string, unknown>, onDone?: () => void) => {
    if (!snapshot) return;
    if (!socket.connected) {
      connect();
      setMessage('Reconnecting to game server… please try again in a moment.');
      return;
    }
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      setMessage('Server did not respond. Please verify your backend is running or up to date.');
    }, 5000);
    socket.emit(event, { roomCode: snapshot.roomCode, ...payload }, (result: any) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      onDone?.();
      if (result?.state) setSnapshot(result.state);
      if (result?.ok) setMessage('');
      else if (result?.error) setMessage(result.error);
    });
  };

  const addBot = () => emitLobbyAction('add_bot', { botDifficulty: lobbyBotDifficulty });

  const fillBots = () => emitLobbyAction('fill_bots', { botDifficulty: lobbyBotDifficulty });

  const updateLobbyBotDifficulty = (diff: BotDifficulty) => {
    setLobbyBotDifficulty(diff);
    if (!snapshot) return;
    if (snapshot.players.some((p) => p.isBot)) {
      emitLobbyAction('set_bot_difficulty', { botDifficulty: diff });
    }
  };

  const resumeFromAfk = () => {
    if (!snapshot || localMatchState) return;
    socket.emit('resume_from_afk', { roomCode: snapshot.roomCode }, (res: any) => {
      if (res?.state) setSnapshot(res.state);
    });
  };

  const claimDailyQuest = (questKey: DailyQuestItem['key']) => {
    if (!socket.connected || claimingQuestKey) return;
    setClaimingQuestKey(questKey);
    socket.emit('claim_daily_quest', { key: questKey }, (res: any) => {
      setClaimingQuestKey(null);
      if (!res?.ok) {
        if (res?.error) setMessage(res.error);
        return;
      }
      AudioEngine.playSix();
      triggerHaptic('success');
      if (res.profile) setAccountProfile(res.profile);
      if (res.stats) setMyStats(res.stats);
      if (Array.isArray(res.achievements)) setAchievements(res.achievements);
      if (Array.isArray(res.dailyQuests)) setDailyQuests(res.dailyQuests);
    });
  };

  const removeBot = (botId: string) => {
    setSwapSourceSeat(null);
    emitLobbyAction('remove_bot', { botId });
  };

  const swapSeats = (fromSeat: number, toSeat: number) => {
    setSwapSourceSeat(null);
    if (!snapshot || fromSeat === toSeat) {
      return;
    }
    emitLobbyAction('swap_seats', { fromSeat, toSeat });
  };

  const kickPlayer = (playerId: string) => {
    setSwapSourceSeat(null);
    emitLobbyAction('kick_player', { playerId });
  };

  const updateRules = (nextRules: GameRules) => {
    emitLobbyAction('update_rules', { rules: nextRules });
  };

  const rollDice = () => {
    if (!snapshot || rolling) return;
    if (localMatchState) {
      if (localMatchState.status !== 'playing' || localMatchState.dice !== null) return;
      const curSeat = localMatchState.currentPlayer;
      const activeP = localMatchState.players.find((p) => p.seat === curSeat);
      if (activeP?.isBot) return;
      triggerHaptic('medium');
      AudioEngine.playDiceRoll();
      const val = shouldTriggerPitySix(localMatchState, curSeat) ? 6 : 1 + Math.floor(Math.random() * 6);
      setLastDice(val);
      setRolling(true);
      const rolled = engineRoll(localMatchState, curSeat, val, Date.now());
      const rolledMoves = rolled.dice !== null ? legalTokens(rolled, curSeat, rolled.dice) : [];
      window.setTimeout(() => {
        setRolling(false);
        if (rolledMoves.length === 1 && rolled.dice !== null) {
          setLocalUndoStack((s) => [...s.slice(-11), localMatchState]);
          const res = engineMoveToken(rolled, curSeat, rolledMoves[0], rolled.dice, Date.now());
          applyLocalTurnAudioAndEffects(rolled, res.state, res);
          setLocalMatchState(res.state);
          setSnapshot(toLocalSnapshot(res.state));
        } else {
          setLocalUndoStack((s) => [...s.slice(-11), localMatchState]);
          setLocalMatchState(rolled);
          setSnapshot(toLocalSnapshot(rolled));
        }
      }, 260);
      return;
    }
    triggerHaptic('medium');
    setRolling(true);
    const spinStartedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let settled = false;
    const actionId = `roll_${snapshot.version}_${Date.now()}`;
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      setRolling(false);
      if (socket.connected) {
        socket.emit('request_game_state', snapshot.roomCode);
      }
    }, 6000);
    socket.emit(
      'roll_dice',
      { roomCode: snapshot.roomCode, actionId, expectedVersion: snapshot.version },
      (result: any) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        if (!result?.ok) {
          setRolling(false);
          setMessage(result?.error || 'Unable to roll');
          if (result?.state) setSnapshot(result.state);
          return;
        }
        setLastDice(result.value);
        if (result.value === 6 && result.state?.dice === 6) {
          AudioEngine.playSix();
          triggerHaptic('success');
        }
        if (result.state) setSnapshot(result.state);
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const remainingSpin = Math.max(0, 340 - (now - spinStartedAt));
        if (remainingSpin <= 16) {
          setRolling(false);
        } else {
          window.setTimeout(() => setRolling(false), remainingSpin);
        }
      }
    );
  };

  const moveToken = (token: number) => {
    if (!snapshot || isMoving || !legal.includes(token)) return;
    if (localMatchState) {
      if (localMatchState.status !== 'playing' || localMatchState.dice === null) return;
      const curSeat = localMatchState.currentPlayer;
      setLocalUndoStack((s) => [...s.slice(-11), localMatchState]);
      const res = engineMoveToken(localMatchState, curSeat, token, localMatchState.dice, Date.now());
      applyLocalTurnAudioAndEffects(localMatchState, res.state, res);
      setLocalMatchState(res.state);
      setSnapshot(toLocalSnapshot(res.state));
      return;
    }
    setIsMoving(true);
    triggerHaptic('light');
    let settled = false;
    const currentToken = snapshot.tokens[localSeat]?.[token];
    const isDeploy = currentToken?.kind === 'base';
    const actionId = `move_${snapshot.version}_${token}_${Date.now()}`;
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      setIsMoving(false);
      if (socket.connected) {
        socket.emit('request_game_state', snapshot.roomCode);
      }
    }, 6000);
    socket.emit(
      'move_token',
      { roomCode: snapshot.roomCode, token, actionId, expectedVersion: snapshot.version },
      (result: any) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        setIsMoving(false);
        if (!result?.ok) {
          setMessage(result?.error || 'That pawn cannot move');
          if (result?.state) setSnapshot(result.state);
        } else {
          setMessage('');
          if (isDeploy) {
            AudioEngine.playExit();
            triggerHaptic('success');
          } else {
            AudioEngine.playHop();
          }
          if (result?.state) setSnapshot(result.state);
        }
      }
    );
  };

  // Stable action handlers keep memoized board/cards/dice from churning on countdown ticks.
  const moveTokenRef = useRef(moveToken);
  moveTokenRef.current = moveToken;
  const handleTokenClick = useCallback((token: number) => moveTokenRef.current(token), []);
  const rollDiceRef = useRef(rollDice);
  rollDiceRef.current = rollDice;
  const handleRollDice = useCallback(() => rollDiceRef.current(), []);
  const copyCodeRef = useRef<() => void>(() => { });
  const handleCopyCode = useCallback(() => copyCodeRef.current(), []);
  const handleOpenShare = useCallback(() => setShareModalOpen(true), []);
  const handleToggleRibbon = useCallback(() => setRibbonExpanded((prev) => !prev), []);
  const copyInviteBtnRef = useRef<HTMLButtonElement | null>(null);
  const copyCodeBtnRef = useRef<HTMLButtonElement | null>(null);
  useD3Impulse(copyInviteBtnRef, copiedInvite, { peakScale: 1.06, preset: 'pop', reducedMotion });
  useD3Impulse(copyCodeBtnRef, copiedCode, { peakScale: 1.06, preset: 'pop', reducedMotion });

  const copyCode = () => {
    if (!snapshot) return;
    void copyTextSafe(snapshot.roomCode);
    setCopiedCode(true);
    triggerHaptic('light');
    setMessage('Room code copied to clipboard!');
    setTimeout(() => {
      setCopiedCode(false);
      setMessage('');
    }, 2000);
  };
  copyCodeRef.current = copyCode;

  const copyInvite = () => {
    if (!snapshot) return;
    const roomUrl = buildCanonicalRoomUrl(snapshot.roomCode);
    const shareMessage = buildRoomShareMessage(snapshot.roomCode, roomUrl);
    void copyTextSafe(shareMessage);
    setCopiedInvite(true);
    triggerHaptic('light');
    setMessage('Invite copied to clipboard!');
    setTimeout(() => {
      setCopiedInvite(false);
      setMessage('');
    }, 2000);
  };

  const requestLeave = () => {
    if (snapshot?.status === 'playing' && !isSpectating) {
      triggerHaptic('medium');
      setConfirmExitOpen(true);
      return;
    }
    leave();
  };

  const localPlayer = snapshot?.players.find((p) => p.id === sessionId);
  const localSeat = localMatchState
    ? snapshot?.players.find((p) => p.seat === snapshot.currentPlayer && !p.isBot)
      ? snapshot!.currentPlayer
      : -1
    : isSpectating
      ? -1
      : (localPlayer?.seat ?? -1);
  const actionSeat =
    snapshot && localSeat >= 0 ? effectiveActionSeat(snapshot as any, localSeat as PlayerIndex) : localSeat;
  const isMyTurn =
    snapshot && localSeat >= 0
      ? snapshot.status === 'playing' &&
      snapshot.currentPlayer === localSeat &&
      !snapshot.autopilotSeats?.[localSeat]
      : false;
  /** Turn clock length in seconds, shared by the lobby picker and the turn bar. */
  const turnSeconds = Math.round((snapshot?.turnDurationMs ?? DEFAULT_TURN_DURATION_MS) / 1000);
  const activePlayer = snapshot?.players.find((p) => p.seat === snapshot.currentPlayer);

  const activeRulePills = useMemo(() => {
    const resolved = resolveGameRules(snapshot?.rules);
    const pills: string[] = [];
    if (resolved.boardSize === 6) pills.push('6-Player Hex');
    else if (resolved.boardSize === 8) pills.push('8-Player Oct');
    if (resolved.mode === 'team') {
      pills.push(
        resolved.boardSize === 6 ? 'Team 3v3' : resolved.boardSize === 8 ? 'Team 4v4' : 'Team 2v2'
      );
    } else if (resolved.mode === 'blitz') pills.push('Blitz');
    if (resolved.quickStart) pills.push('Quick Start');
    if (resolved.deployOnOneOrSix) pills.push('Deploy 1 or 6');
    if (resolved.pairFortress) pills.push('Pair Fortress');
    if (resolved.captureToEnterHome) pills.push('Capture for Home');
    if (!resolved.strictThreeSixes) pills.push('3-Sixes Forgiven');
    if (!resolved.homeBonusRoll) pills.push('No Home Bonus');
    if (resolved.pitySixThreshold > 0) pills.push(`Pity 6 (${resolved.pitySixThreshold})`);
    if (turnSeconds !== Math.round(DEFAULT_TURN_DURATION_MS / 1000)) pills.push(`${turnSeconds}s Turn`);
    return pills;
  }, [snapshot?.rules, turnSeconds]);

  const legal = useMemo(
    () =>
      snapshot && snapshot.dice !== null && localSeat >= 0 && localSeat === snapshot.currentPlayer
        ? legalTokens(snapshot as any, localSeat as any, snapshot.dice)
        : [],
    [snapshot, localSeat]
  );

  // One restrained five-second warning per turn (only cues the local player)
  useEffect(() => {
    if (!snapshot || snapshot.status !== 'playing') return;
    if (turnTimeLeft > 5 || turnTimeLeft <= 0) return;
    const key = `${snapshot.currentPlayer}-${snapshot.turnExpiresAt}`;
    if (warnedTurnRef.current === key) return;
    warnedTurnRef.current = key;
    if (snapshot.currentPlayer === localSeat) {
      AudioEngine.playWarningTick();
      if (hapticEnabled) triggerHaptic('warning');
    }
  }, [turnTimeLeft, snapshot, localSeat, hapticEnabled]);

  // Screen readers hear one announcement per turn, never one per socket snapshot
  useEffect(() => {
    if (!snapshot || snapshot.status !== 'playing') return;
    if (snapshot.currentPlayer === localSeat) {
      setTurnAnnouncement(
        snapshot.lastNotice?.type === 'extra_turn' && snapshot.dice === null
          ? 'Your turn again. Extra roll awarded. Roll the dice.'
          : 'Your turn. Roll the dice.'
      );
    } else {
      const active = snapshot.players.find((p) => p.seat === snapshot.currentPlayer);
      setTurnAnnouncement(`${active?.name || 'Player'}'s turn.`);
    }
  }, [snapshot?.currentPlayer, snapshot?.turnExpiresAt, snapshot?.status, localSeat]);

  // Surface active turn in browser tab title when waiting on another window/tab
  useEffect(() => {
    if (snapshot?.status === 'playing' && isMyTurn && !isSpectating) {
      document.title = '🎲 Your Turn! — Chakra';
    } else {
      document.title = 'Chakra — Multiplayer Ludo';
    }
    return () => {
      document.title = 'Chakra — Multiplayer Ludo';
    };
  }, [snapshot?.status, isMyTurn, isSpectating]);

  // Dismiss open modals/drawers on Android/iOS Back gesture instead of exiting the site
  const hasOpenOverlay = Boolean(
    confirmExitOpen ||
    settingsModalOpen ||
    shareModalOpen ||
    activityFeedOpen ||
    quickMatchSheetOpen ||
    entryMode !== null ||
    infoSheet !== null
  );
  const overlayHistoryActiveRef = useRef(false);
  const closingViaPopstateRef = useRef(false);
  const ignoreNextPopstateRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      if (ignoreNextPopstateRef.current > 0) {
        ignoreNextPopstateRef.current -= 1;
        return;
      }
      if (!overlayHistoryActiveRef.current) return;
      overlayHistoryActiveRef.current = false;
      closingViaPopstateRef.current = true;
      setConfirmExitOpen(false);
      setSettingsModalOpen(false);
      setShareModalOpen(false);
      setActivityFeedOpen(false);
      setQuickMatchSheetOpen(false);
      setEntryMode(null);
      setInfoSheet(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (hasOpenOverlay) {
      if (!overlayHistoryActiveRef.current) {
        overlayHistoryActiveRef.current = true;
        window.history.pushState({ ...(window.history.state || {}), chakraOverlay: true }, '');
      }
      return;
    }
    if (closingViaPopstateRef.current) {
      closingViaPopstateRef.current = false;
      return;
    }
    if (overlayHistoryActiveRef.current) {
      overlayHistoryActiveRef.current = false;
      if (window.history.state?.chakraOverlay) {
        ignoreNextPopstateRef.current += 1;
        window.history.back();
      }
    }
  }, [hasOpenOverlay]);

  // Restore in-progress Pass & Play match on refresh when not rejoining an online room
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (localStorage.getItem('ludo-room')) return;
    if (extractRoomCodeFromLocation(window.location)) return;
    const saved = readStoredLocalMatch();
    if (!saved) return;
    const actingSeat = effectiveActionSeat(saved.state, saved.state.currentPlayer);
    const actingId =
      saved.state.players.find((p) => p.seat === actingSeat)?.id || saved.state.players[0]?.id || 'local_0';
    setLocalMatchState(saved.state);
    setLocalUndoStack(saved.undoStack);
    setSessionId(actingId);
    setSnapshot(toLocalSnapshot(saved.state));
    setMessage('Resumed local Pass & Play match.');
    window.setTimeout(() => setMessage((m) => (m === 'Resumed local Pass & Play match.' ? '' : m)), 2200);
  }, []);

  // Returning players opening /room/:roomCode (or ?room=) directly enter the validated lobby
  useEffect(() => {
    const inviteCode = initialInviteCodeRef.current;
    if (!inviteCode || inviteCode.length !== 6) return;
    if (autoJoinInviteRef.current) return;
    if (!connected || authLoading || snapshot || localMatchState || isJoining) return;
    if (typeof window !== 'undefined' && localStorage.getItem('ludo-room')) return;
    const savedName = hasSavedIdentityOnBootRef.current
      ? (typeof localStorage !== 'undefined' ? localStorage.getItem('ludo_player_name') || '' : '').trim()
      : accountProfile?.accountType === 'google'
        ? (accountProfile.username || '').trim()
        : '';
    if (!savedName) return;
    autoJoinInviteRef.current = true;
    setIsJoining(true);
    socket.emit('join_room', { roomCode: inviteCode, name: savedName, avatarId }, (result: any) => {
      setIsJoining(false);
      if (!result?.ok) {
        const errText = String(result?.error || 'Unable to join room. Verify the code.');
        setMessage(errText);
        if (/full|started/i.test(errText)) {
          setSpectatePromptCode(inviteCode);
        }
        return;
      }
      localStorage.setItem('ludo-room', result.roomCode);
      setEntryMode(null);
      setInfoSheet(null);
      setSnapshot(result.state);
      setMessage('Joined the royal salon.');
    });
  }, [connected, authLoading, snapshot, localMatchState, isJoining, accountProfile, avatarId]);

  // Preload Pixi board chunk cleanly as soon as a table or reconnect starts
  useEffect(() => {
    if (snapshot || restoringSession) {
      void import('./Board2D');
    }
  }, [snapshot, restoringSession]);

  // Keep Pass & Play snapshot synced while playing and clear when finished or exited
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (localMatchState?.status === 'playing') {
      prevLocalMatchStatusRef.current = 'playing';
      try {
        localStorage.setItem(
          LOCAL_PASSPLAY_STORAGE_KEY,
          JSON.stringify({ state: localMatchState, undoStack: localUndoStack.slice(-15) }),
        );
      } catch {
        // Ignore storage quota errors
      }
      return;
    }
    if (prevLocalMatchStatusRef.current === 'playing') {
      prevLocalMatchStatusRef.current = localMatchState?.status ?? null;
      try {
        localStorage.removeItem(LOCAL_PASSPLAY_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }, [localMatchState, localUndoStack]);

  // Desktop keyboard controls: Space/R rolls, 1–4 select a legal pawn, Escape closes panels
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (
        settingsModalOpen ||
        shareModalOpen ||
        activityFeedOpen ||
        quickMatchSheetOpen ||
        confirmExitOpen ||
        Boolean(queueState?.queued)
      ) {
        return;
      }
      if (!snapshot || snapshot.status !== 'playing') return;

      const key = e.key.toLowerCase();
      if ((key === ' ' || key === 'r') && isMyTurn && snapshot.dice === null && !rolling && !isMoving) {
        e.preventDefault();
        rollDice();
        return;
      }
      if (/^[1-4]$/.test(key) && isMyTurn && snapshot.dice !== null && !isMoving) {
        const tokenIdx = Number(key) - 1;
        if (legal.includes(tokenIdx)) {
          e.preventDefault();
          moveToken(tokenIdx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    snapshot,
    isMyTurn,
    rolling,
    isMoving,
    legal,
    settingsModalOpen,
    shareModalOpen,
    activityFeedOpen,
    quickMatchSheetOpen,
    confirmExitOpen,
  ]);

  /**
   * Master Design Top Header
   * Matching 3-color clover logo + LUDO + MULTIPLAYER pill + circular controls.
   */
  const renderStatusBanners = () => (
    <>
      {!connected && (
        <div className="reconnect-floating-banner" role="alert">
          <span className="reconnect-spinner" />
          <span>Reconnecting to game server… Actions locked.</span>
        </div>
      )}

      {reconnectToast && connected && (
        <div className="reconnect-success-toast" role="status">
          <span className="reconnect-success-icon">✓</span>
          <span>Reconnected — you're back at the table.</span>
        </div>
      )}

      {autoMoveNotice && snapshot?.status === 'playing' && (
        <div
          key={autoMoveNotice.id}
          className={`auto-move-toast auto-move-toast-${autoMoveNotice.reason}`}
          role="status"
          aria-live="polite"
        >
          <span>{autoMoveNotice.message}</span>
        </div>
      )}
    </>
  );

  const renderHeader = (actions?: React.ReactNode) => (
    <>
      <AppHeader
        actions={actions}
        isMuted={isMuted}
        onToggleSound={toggleSound}
        onOpenSettings={() => {
          triggerHaptic('light');
          setSettingsModalOpen(true);
        }}
        showMatchControls={Boolean(snapshot)}
        onOpenShare={() => {
          triggerHaptic('light');
          setShareModalOpen(true);
        }}
        onToggleFeed={() => {
          triggerHaptic('light');
          setActivityFeedOpen((prev) => !prev);
        }}
        unreadFeedCount={activityLog.length}
        showExitButton={Boolean(snapshot && snapshot.status !== 'lobby')}
        onExit={requestLeave}
      />

      {renderStatusBanners()}
    </>
  );

  const renderModals = () => (
    <>
      {snapshot && (
        <ShareModal
          roomCode={snapshot.roomCode}
          isOpen={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          triggerHaptic={triggerHaptic}
        />
      )}
      <Modal
        isOpen={confirmExitOpen}
        onClose={() => setConfirmExitOpen(false)}
        title="Leave Live Match?"
        eyebrow="ACTIVE TABLE"
        ariaLabel="Leave Live Match"
        maxWidth={400}
        cardClassName="leave-confirm-modal"
      >
        <div className="leave-confirm-modal-body">
          <p className="leave-confirm-modal-copy">
            {localMatchState
              ? 'Leaving now will clear this saved Pass & Play match from your device.'
              : 'Leaving during a live match forfeits your seat to the remaining players.'}
          </p>
          <div className="leave-confirm-actions">
            <Button
              variant="secondary"
              size="sm"
              label="Stay at Table"
              onClick={() => setConfirmExitOpen(false)}
            />
            <Button
              variant="destructive"
              size="sm"
              label="Leave Match"
              onClick={leave}
            />
          </div>
        </div>
      </Modal>
      <SettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        soundEnabled={!isMuted}
        onToggleSound={toggleSound}
        musicEnabled={musicEnabled}
        onToggleMusic={toggleMusic}
        winterChimesEnabled={winterChimesEnabled}
        onToggleWinterChimes={toggleWinterChimes}
        sfxVolume={sfxVolume}
        onVolumeChange={changeVolume}
        captureHints={captureHints}
        onToggleCaptureHints={toggleCaptureHints}
        hapticEnabled={hapticEnabled}
        onToggleHaptic={toggleHaptic}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={toggleReducedMotion}
        boardTheme={boardTheme}
        onChangeBoardTheme={changeBoardTheme}
        pawnSkin={pawnSkin}
        onChangePawnSkin={changePawnSkin}
        boardTilt3D={boardTilt3D}
        onToggleBoardTilt3D={toggleBoardTilt3D}
        inRoom={Boolean(snapshot)}
        activeRulePills={activeRulePills}
        turnSeconds={turnSeconds}
        onLeaveMatch={() => {
          setSettingsModalOpen(false);
          leave();
        }}
        triggerHaptic={triggerHaptic}
      />
      <ActivityFeed
        items={activityLog}
        isOpen={activityFeedOpen}
        onToggle={() => setActivityFeedOpen((prev) => !prev)}
        onClose={() => setActivityFeedOpen(false)}
      />

      <Modal
        isOpen={quickMatchSheetOpen}
        onClose={() => setQuickMatchSheetOpen(false)}
        title="Quick Match Modes"
        eyebrow="CHAKRA ARENA"
        ariaLabel="Quick Match Modes"
        maxWidth={540}
        cardClassName="info-modal-card"
      >
        <div className="quick-match-body">
          <div className="entry-variant-row" role="group" aria-label="AI personality">
            <span className="lobby-ai-diff-label">AI STYLE:</span>
            {(['casual', 'balanced', 'hunter'] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                className={`entry-variant-chip ${lobbyBotDifficulty === diff ? 'is-active' : ''}`}
                onClick={() => setLobbyBotDifficulty(diff)}
              >
                {diff === 'casual' ? 'Casual' : diff === 'balanced' ? 'Balanced' : 'Hunter'}
              </button>
            ))}
          </div>

          <div className="entry-variant-row" role="group" aria-label="Board size">
            <span className="lobby-ai-diff-label">BOARD:</span>
            {([4, 6, 8] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                className={`entry-variant-chip ${createBoardSize === sz ? 'is-active' : ''}`}
                onClick={() => setCreateBoardSize(sz)}
              >
                {sz === 4 ? '4P Classic' : sz === 6 ? '6P Hex' : '8P Oct'}
              </button>
            ))}
          </div>

          <div className="quick-match-grid">
            <button
              type="button"
              className="quick-match-card"
              onClick={() => joinPublicQueue('classic', 2)}
            >
              <strong>🌐 Public Arena (2P)</strong>
              <span>Match live opponents fast — AI fills empty seats if needed</span>
            </button>
            <button
              type="button"
              className="quick-match-card"
              onClick={() => startSoloMatch('classic', lobbyBotDifficulty, createBoardSize)}
            >
              <strong>🤖 Solo vs Chakra AI ({createBoardSize}P)</strong>
              <span>Instant {createBoardSize}-player battle vs {lobbyBotDifficulty} AI bots</span>
            </button>
            <button
              type="button"
              className="quick-match-card"
              onClick={() => startSoloMatch('blitz', lobbyBotDifficulty, createBoardSize)}
            >
              <strong>⚡ 5-Min Royal Blitz</strong>
              <span>Timed points battle — captures (+25) & crown (+50)</span>
            </button>
            <button
              type="button"
              className="quick-match-card"
              onClick={() => {
                setQuickMatchSheetOpen(false);
                setCreateFlowMode('passplay');
                setEntryMode('create');
              }}
            >
              <strong>🛋️ Pass &amp; Play</strong>
              <span>2–8 local players on one device with Move Undo</span>
            </button>
          </div>

          <button
            type="button"
            className="entry-variant-chip"
            onClick={() => joinPublicQueue('team', createBoardSize)}
          >
            🛡️ Queue Public Team{' '}
            {createBoardSize === 6
              ? '3v3 (6 Players)'
              : createBoardSize === 8
                ? '4v4 (8 Players)'
                : '2v2 (Red+Yellow vs Green+Blue)'}
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(queueState?.queued)}
        onClose={cancelPublicQueue}
        title="Finding Opponents"
        eyebrow="PUBLIC ARENA QUEUE"
        ariaLabel="Finding Opponents"
        maxWidth={440}
        cardClassName="info-modal-card"
      >
        {queueState && (
          <div className="quick-match-body">
            <p className="home-modal-hint">
              Mode: <strong>{queueState.mode.toUpperCase()}</strong> · Waiting ({queueState.waitingCount}/
              {queueState.targetCount} players)
            </p>
            <p className="home-modal-hint">
              Auto-starting with Chakra AI backfill in{' '}
              <QueueCountdownSeconds waitEndsAt={queueState.waitEndsAt} serverNow={queueState.serverNow} />…
            </p>
            <button type="button" className="rv-entry-submit entry-palace-submit winter-cap-host" onClick={fillQueueWithBotsNow}>
              <WinterSnowCap variant="pill" />
              Start Now with AI
            </button>
            <button type="button" className="spectate-prompt-btn" onClick={cancelPublicQueue}>
              Cancel Search
            </button>
          </div>
        )}
      </Modal>
    </>
  );

  const renderCurrentView = () => {
    // =========================================================================
    // VIEW 0: RESTORING A SAVED TABLE (skeletons, no layout jump)
    // =========================================================================
    if (!snapshot && restoringSession) {
      return (
        <GameBackground dimmed>
          <main className="match-skeleton-page" aria-busy="true" aria-label="Restoring your match">
            <WinterSnowfallOverlay variant="bg" tone="dark" />
            {renderHeader()}
            <div className="match-skeleton">
              <div className="skeleton-info-bar skeleton-shimmer" />
              <div className="skeleton-ribbon">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="skeleton-player-card skeleton-shimmer" />
                ))}
              </div>
              <div className="skeleton-main">
                <div className="skeleton-board skeleton-shimmer" />
                <div className="skeleton-side">
                  <div className="skeleton-panel skeleton-shimmer" />
                  <div className="skeleton-panel skeleton-shimmer" />
                </div>
              </div>
            </div>
          </main>
          <AppFooter />
        </GameBackground>
      );
    }

    // =========================================================================
    // VIEW 1: HOME (Palace royal landing)
    // =========================================================================
    if (!snapshot) {
      const entryTitle = entryMode === 'join' ? 'Join Room' : 'Create Room';
      const entryBusy = entryMode === 'join' ? isJoining : isCreating;
      const entryReady = entryMode === 'join' ? canJoin && roomInput.trim().length === 6 : canJoin;
      const profileDisplayName = name.trim() || 'Jarvis';
      const profileXp = accountProfile?.xp ?? myStats?.xp ?? 0;
      const profileLevel = accountProfile?.level ?? 1 + Math.floor(profileXp / 150);
      const profileXpPct = Math.round(((profileXp % 150) / 150) * 100);
      const infoTitleMap: Record<'rules' | 'leaderboard' | 'stats' | 'profile', string> = {
        leaderboard: 'Leaderboard',
        rules: 'How to Play',
        stats: 'Player Stats',
        profile: 'Player Profile',
      };
      const infoTitle = infoSheet ? infoTitleMap[infoSheet] : 'How to Play';

      const hasClaimableQuest = dailyQuests.some((q) => q.completed && !q.claimed);
      const activeSkinOpt = PAWN_SKIN_OPTIONS.find((opt) => opt.id === pawnSkin) ?? PAWN_SKIN_OPTIONS[0];
      const cycleHomePawnSkin = () => {
        const idx = PAWN_SKIN_OPTIONS.findIndex((opt) => opt.id === pawnSkin);
        const next = PAWN_SKIN_OPTIONS[(idx + 1) % PAWN_SKIN_OPTIONS.length];
        if (next) changePawnSkin(next.id);
      };

      return (
        <GameBackground>
          <main
            className={`rv-home ${reducedMotion ? 'reduced-motion' : ''}`}
            data-board-theme={boardTheme}
            data-pawn-skin={pawnSkin}
          >
            <HomeScenicBackdrop boardTheme={boardTheme} />

            {/* Header Bar: Profile Chip (left) + Framed Utility Icons (right) */}
            <header className="home-header">
              <button
                type="button"
                className="home-profile-chip winter-cap-host"
                onClick={() => setInfoSheet('profile')}
                aria-label={`Player profile: ${profileDisplayName}, Level ${profileLevel}`}
              >
                <WinterSnowCap variant="pill" />
                <span className="home-avatar-ring">
                  <PlayerAvatar
                    seat={0}
                    avatarId={avatarId}
                    name={profileDisplayName}
                    size={52}
                    showCrown={false}
                    showSeatBadge={false}
                    className="home-avatar-svg"
                  />
                  {hasClaimableQuest && <span className="home-quest-dot" title="Daily quest reward ready to claim!" />}
                </span>
                <span className="home-profile-meta">
                  <span className="home-profile-name-row">
                    <span>{profileDisplayName}</span>
                    <CrownEmojiBadge />
                  </span>
                  <span className="home-profile-level">
                    Level <D3OdometerNumber value={profileLevel} durationMs={400} reducedMotion={reducedMotion} />
                  </span>
                  <span className="home-xp-bar" aria-hidden="true">
                    <span className="home-xp-fill" style={{ width: `${profileXpPct}%`, display: 'block' }} />
                  </span>
                </span>
              </button>

              <div className="home-header-actions">
                <button
                  type="button"
                  className="home-square-btn winter-cap-host"
                  onClick={() => setInfoSheet('leaderboard')}
                  aria-label="Leaderboard"
                  title="Leaderboard"
                >
                  <WinterSnowCap variant="icon" />
                  <HomeTrophySvg />
                </button>
                <button
                  type="button"
                  className="home-square-btn winter-cap-host"
                  onClick={() => setInfoSheet('stats')}
                  aria-label="Player stats"
                  title="Player stats"
                >
                  <WinterSnowCap variant="icon" />
                  <HomeBarsSvg />
                </button>
                <button
                  type="button"
                  className="home-square-btn winter-cap-host"
                  onClick={() => setSettingsModalOpen(true)}
                  aria-label="Open settings"
                  title="Settings"
                >
                  <WinterSnowCap variant="icon" />
                  <HomeGearSvg />
                </button>
                <button
                  type="button"
                  className="home-square-btn home-desktop-only-btn winter-cap-host"
                  onClick={() => openEntry('join')}
                  aria-label="Join with room code"
                  title="Join with room code"
                >
                  <WinterSnowCap variant="icon" />
                  <HomeExitSvg />
                </button>
              </div>
            </header>

            <div className="home-account-bar">
              <button
                type="button"
                className={`home-auth-pill ${accountType === 'google' ? 'is-synced' : ''}`}
                onClick={() => (accountType === 'google' ? setInfoSheet('profile') : void handleGoogleSignIn())}
                title={accountType === 'google' ? `Signed in (${accountProfile?.email || profileDisplayName})` : 'Sign in with Google'}
                aria-label={accountType === 'google' ? 'Google account connected' : 'Sign in with Google'}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                  {accountType === 'google' ? (
                    <path
                      fill="currentColor"
                      d="M12 2 4 5.5v5.6c0 5.1 3.4 9.8 8 10.9 4.6-1.1 8-5.8 8-10.9V5.5L12 2Zm-1.1 13.3-3.2-3.2 1.4-1.4 1.8 1.8 4-4 1.4 1.4-5.4 5.4Z"
                    />
                  ) : (
                    <>
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.02c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.27v3.12A11.99 11.99 0 0 0 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.26A7.19 7.19 0 0 1 4.9 12c0-.79.14-1.56.38-2.26V6.62H1.27A11.99 11.99 0 0 0 0 12c0 1.93.46 3.76 1.27 5.38l4.01-3.12Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.27 6.62l4.01 3.12C6.23 6.88 8.88 4.77 12 4.77Z"
                      />
                    </>
                  )}
                </svg>
                <span className="home-auth-pill-label">
                  {accountType === 'google'
                    ? 'Google Synced · Account'
                    : authLoading
                      ? 'Connecting with Google…'
                      : 'Guest Mode · Sign in with Google'}
                </span>
              </button>
            </div>

            {kickedNotice && (
              <div className="home-recovery-strip is-warning" role="alert">
                <div className="home-recovery-text">
                  <strong>Removed from Room</strong>
                  <span>{kickedNotice}</span>
                </div>
                <button
                  type="button"
                  className="home-recovery-btn"
                  onClick={() => setKickedNotice(null)}
                >
                  Dismiss
                </button>
              </div>
            )}

            {authError && (
              <div className="home-recovery-strip is-warning" role="alert">
                <div className="home-recovery-text">
                  <strong>Account Notice</strong>
                  <span>{authError}</span>
                </div>
                <button
                  type="button"
                  className="home-recovery-btn"
                  onClick={() => setAuthError(null)}
                >
                  Dismiss
                </button>
              </div>
            )}

            {activeMatch && (
              <div className="home-recovery-strip" role="status">
                <div className="home-recovery-text">
                  <strong>Active Match Ready · Room #{activeMatch.roomCode}</strong>
                  <span>
                    {activeMatch.status === 'playing'
                      ? `Match in progress (v${activeMatch.version}) — resume right where you left off.`
                      : `Waiting room open with ${activeMatch.playerCount} player(s).`}
                  </span>
                </div>
                <button
                  type="button"
                  className="home-recovery-btn"
                  onClick={() => resumeRecoveredMatch(activeMatch.roomCode)}
                >
                  Resume Match
                </button>
              </div>
            )}

            {/* Centered Stage: Lotus Crest + Ludo Wordmark + Pawns/Die Court + CTAs + 4 Feature Cards */}
            <section className="home-stage">
              <HomeHeroHeader />

              <HomeCenterpieceIllustration boardTheme={boardTheme} pawnSkin={pawnSkin} reducedMotion={reducedMotion} />

              <div className="home-chamber-strip" role="group" aria-label="Preview board chamber">
                <D3RubberGroup
                  activeKey={boardTheme}
                  className="home-chamber-theme-group"
                  pillClassName="is-chamber"
                  reducedMotion={reducedMotion}
                >
                  {BOARD_THEME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`home-chamber-pill ${boardTheme === opt.id ? 'is-active' : ''}`}
                      aria-pressed={boardTheme === opt.id}
                      onClick={() => changeBoardTheme(opt.id)}
                      title={`Preview ${opt.label}`}
                    >
                      <span className="home-chamber-dot" style={{ backgroundColor: opt.swatch }} aria-hidden="true" />
                      <span>{opt.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </D3RubberGroup>
                <span className="home-chamber-divider" aria-hidden="true" />
                <button
                  type="button"
                  className="home-chamber-pill home-pawn-skin-pill"
                  onClick={cycleHomePawnSkin}
                  title={`Cycle Pawn Finish (Current: ${activeSkinOpt.label})`}
                  aria-label={`Pawn finish ${activeSkinOpt.label}, tap to cycle`}
                >
                  <span className="home-chamber-dot is-diamond" style={{ backgroundColor: activeSkinOpt.swatch }} aria-hidden="true" />
                  <span>{activeSkinOpt.label.split(' ').pop()}</span>
                </button>
                <span className="home-chamber-divider" aria-hidden="true" />
                <SeasonalEditionSwitchPill />
              </div>

              <div className="home-cta-row rv-cta-row">
                <button
                  type="button"
                  className="home-cta-btn home-cta-create winter-cap-host"
                  onClick={() => openEntry('create')}
                >
                  <WinterSnowCap variant="cta-create" />
                  <HomePlusSvg />
                  <span>Create Room</span>
                </button>
                <button
                  type="button"
                  className="home-cta-btn home-cta-join winter-cap-host"
                  onClick={() => openEntry('join')}
                >
                  <WinterSnowCap variant="cta-join" />
                  <HomeUsersSolidSvg />
                  <span>Join Room</span>
                </button>
              </div>

              <div className="home-tiles-grid" role="navigation" aria-label="Quick actions">
                <button
                  type="button"
                  className="home-tile-card winter-cap-host"
                  onClick={() => openEntry('create')}
                >
                  <WinterSnowCap variant="tile-1" />
                  <HomeUsersSolidSvg />
                  <span>
                    Play with
                    <br />
                    Friends
                  </span>
                </button>
                <button
                  type="button"
                  className="home-tile-card winter-cap-host"
                  onClick={() => setQuickMatchSheetOpen(true)}
                >
                  <WinterSnowCap variant="tile-2" />
                  <HomeBoltSolidSvg />
                  <span>
                    Quick
                    <br />
                    Match
                  </span>
                </button>
                <button
                  type="button"
                  className="home-tile-card winter-cap-host"
                  onClick={() => setInfoSheet('leaderboard')}
                >
                  <WinterSnowCap variant="tile-3" />
                  <HomeCrownSolidSvg />
                  <span>Leaderboard</span>
                </button>
                <button
                  type="button"
                  className="home-tile-card winter-cap-host"
                  onClick={() => setInfoSheet('rules')}
                >
                  <WinterSnowCap variant="tile-4" />
                  <HomeBookSolidSvg />
                  <span>How to Play</span>
                </button>
              </div>
            </section>

            <Modal
              isOpen={entryMode !== null}
              onClose={() => setEntryMode(null)}
              title={entryTitle}
              ariaLabel={entryTitle}
              maxWidth={540}
              hideHeader
              cardClassName="entry-palace-modal-card"
            >
              <div className="entry-palace-shell">
                <EntryPalaceBackdropSvg />
                <button
                  type="button"
                  className="entry-palace-close-btn"
                  aria-label="Close"
                  onClick={() => setEntryMode(null)}
                >
                  <CloseIcon size={16} />
                </button>

                <header className="entry-palace-head">
                  <EntryTitleCartouche
                    title={
                      entryMode === 'join'
                        ? 'Join Room'
                        : createFlowMode === 'passplay'
                          ? 'Pass & Play'
                          : createFlowMode === 'arena'
                            ? 'Public Arena'
                            : entryTitle
                    }
                  />
                </header>

                <div className="rv-entry">
                  {entryMode === 'create' && (
                    <D3RubberGroup
                      activeKey={createFlowMode}
                      className="entry-mode-tabs"
                      pillClassName="is-entry-tab"
                      reducedMotion={reducedMotion}
                      role="tablist"
                      aria-label="Room mode"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={createFlowMode === 'online'}
                        className={`entry-mode-tab ${createFlowMode === 'online' ? 'is-active' : ''}`}
                        onClick={() => {
                          setCreateFlowMode('online');
                          setMessage('');
                        }}
                      >
                        Online Table
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={createFlowMode === 'arena'}
                        className={`entry-mode-tab ${createFlowMode === 'arena' ? 'is-active' : ''}`}
                        onClick={() => {
                          setCreateFlowMode('arena');
                          setMessage('');
                        }}
                      >
                        Public Arena
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={createFlowMode === 'passplay'}
                        className={`entry-mode-tab ${createFlowMode === 'passplay' ? 'is-active' : ''}`}
                        onClick={() => {
                          setCreateFlowMode('passplay');
                          setMessage('');
                        }}
                      >
                        Pass &amp; Play
                      </button>
                    </D3RubberGroup>
                  )}

                  {createFlowMode !== 'passplay' || entryMode === 'join' ? (
                    <label className="rv-field">
                      <span className="entry-field-label">
                        <EntryUserIconSvg />
                        <span>YOUR NAME</span>
                      </span>
                      <div className="entry-palace-input-wrap">
                        <input
                          className="royal-input"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (message) setMessage('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && entryReady) {
                              e.preventDefault();
                              if (entryMode === 'join') join();
                              else create();
                            }
                          }}
                          maxLength={16}
                          placeholder="Enter your name"
                          autoFocus
                          autoComplete="off"
                        />
                        <EntryInputMandalaSvg />
                      </div>
                    </label>
                  ) : (
                    <>
                      <D3RubberGroup
                        activeKey={selectedGameMode === 'team' ? 4 : localPassCount}
                        className="entry-variant-row"
                        pillClassName="is-entry-tab"
                        reducedMotion={reducedMotion}
                        role="group"
                        aria-label="Pass and play player count"
                      >
                        <span className="lobby-ai-diff-label">PLAYERS:</span>
                        {([2, 3, 4, 5, 6, 7, 8] as const).map((cnt) => {
                          const teamDisabled =
                            selectedGameMode === 'team' && cnt !== 4 && cnt !== 6 && cnt !== 8;
                          const activeCnt =
                            selectedGameMode === 'team' ? createBoardSize : localPassCount;
                          return (
                            <button
                              key={cnt}
                              type="button"
                              disabled={teamDisabled}
                              className={`entry-variant-chip ${activeCnt === cnt ? 'is-active' : ''}`}
                              onClick={() => {
                                setLocalPassCount(cnt);
                                if (cnt === 4 || cnt === 6 || cnt === 8) {
                                  setCreateBoardSize(cnt);
                                }
                              }}
                            >
                              {cnt}P
                            </button>
                          );
                        })}
                      </D3RubberGroup>
                      <div className="passplay-roster">
                        {Array.from(
                          {
                            length:
                              selectedGameMode === 'team' ? createBoardSize : localPassCount,
                          },
                          (_, idx) => {
                            const dotColor = colorHex[COLORS[idx] ?? 'red'] ?? '#ED3945';
                            return (
                              <div key={idx} className="passplay-seat-row">
                                <span className="passplay-seat-dot" style={{ background: dotColor }} />
                              <input
                                className="passplay-seat-input"
                                maxLength={14}
                                value={localPassNames[idx] ?? `Player ${idx + 1}`}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setLocalPassNames((prev) => prev.map((n, i) => (i === idx ? val : n)));
                                }}
                                aria-label={`Player ${idx + 1} name`}
                              />
                              {idx > 0 && (
                                <button
                                  type="button"
                                  className={`passplay-ai-toggle ${localPassBots[idx] ? 'is-bot' : ''}`}
                                  onClick={() =>
                                    setLocalPassBots((prev) => prev.map((b, i) => (i === idx ? !b : b)))
                                  }
                                >
                                  {localPassBots[idx] ? 'AI' : 'Human'}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {entryMode === 'create' && (
                    <>
                      <D3RubberGroup
                        activeKey={selectedGameMode}
                        className="entry-variant-row"
                        pillClassName="is-entry-tab"
                        reducedMotion={reducedMotion}
                        role="group"
                        aria-label="Game format"
                      >
                        {(
                          [
                            { id: 'classic', label: 'Classic' },
                            {
                              id: 'team',
                              label:
                                createBoardSize === 6
                                  ? 'Team 3v3'
                                  : createBoardSize === 8
                                    ? 'Team 4v4'
                                    : 'Team 2v2',
                            },
                            { id: 'blitz', label: '5m Blitz' },
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            className={`entry-variant-chip ${selectedGameMode === m.id ? 'is-active' : ''}`}
                            onClick={() => setSelectedGameMode(m.id)}
                          >
                            {m.label}
                          </button>
                        ))}
                        {createFlowMode === 'arena' && (
                          <button
                            type="button"
                            className="entry-variant-chip is-queue-count"
                            onClick={() => {
                              const order: ReadonlyArray<2 | 4 | 6 | 8> =
                                selectedGameMode === 'team' ? [4, 6, 8] : [2, 4, 6, 8];
                              const next = order[(order.indexOf(arenaSize) + 1) % order.length] ?? 4;
                              setArenaSize(next);
                              if (next === 4 || next === 6 || next === 8) setCreateBoardSize(next);
                            }}
                          >
                            {selectedGameMode === 'team' && arenaSize < 4 ? 4 : arenaSize}P Queue
                          </button>
                        )}
                      </D3RubberGroup>
                      {createFlowMode === 'online' && (
                        <D3RubberGroup
                          activeKey={createBoardSize}
                          className="entry-variant-row"
                          pillClassName="is-entry-tab"
                          reducedMotion={reducedMotion}
                          role="group"
                          aria-label="Board size"
                        >
                          <span className="lobby-ai-diff-label">BOARD:</span>
                          {([4, 6, 8] as const).map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              className={`entry-variant-chip ${createBoardSize === sz ? 'is-active' : ''}`}
                              onClick={() => setCreateBoardSize(sz)}
                            >
                              {sz === 4 ? '4P Classic' : sz === 6 ? '6P Hex' : '8P Oct'}
                            </button>
                          ))}
                        </D3RubberGroup>
                      )}
                    </>
                  )}

                  {entryMode === 'join' && (
                    <label className="rv-field">
                      <span className="entry-field-label">
                        <EntryKeyIconSvg />
                        <span>ROOM CODE</span>
                      </span>
                      <div className="entry-palace-input-wrap">
                        <input
                          className="royal-input"
                          value={roomInput}
                          onChange={(e) => {
                            setRoomInput(e.target.value.toUpperCase());
                            if (message) setMessage('');
                            if (spectatePromptCode) setSpectatePromptCode(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && entryReady) {
                              e.preventDefault();
                              join();
                            }
                          }}
                          maxLength={6}
                          placeholder="ABC123"
                          autoComplete="off"
                        />
                        <EntryInputMandalaSvg />
                      </div>
                    </label>
                  )}

                  {message && <div className="table-error-banner">{message}</div>}
                  {entryMode === 'join' && spectatePromptCode && (
                    <button
                      type="button"
                      className="spectate-prompt-btn"
                      onClick={() => spectateRoom(spectatePromptCode)}
                    >
                      👁️ Watch Room #{spectatePromptCode} as Spectator
                    </button>
                  )}

                  <div className="entry-submit-ornament-row">
                    <LobbyButtonFlourishSvg side="left" />
                    <button
                      type="button"
                      className="rv-entry-submit entry-palace-submit winter-cap-host"
                      disabled={createFlowMode === 'passplay' ? false : !entryReady}
                      aria-disabled={createFlowMode === 'passplay' ? false : !entryReady}
                      onClick={() => (entryMode === 'join' ? join() : create())}
                    >
                      <WinterSnowCap variant="pill" />
                      <EntryDoubleDiceSvg />
                      <span>
                        {entryBusy
                          ? entryMode === 'join'
                            ? 'Entering Room…'
                            : 'Creating Room…'
                          : entryMode === 'join'
                            ? 'Join Room'
                            : createFlowMode === 'passplay'
                              ? 'Start Pass & Play'
                              : createFlowMode === 'arena'
                                ? 'Find Live Match'
                                : 'Create Room'}
                      </span>
                    </button>
                    <LobbyButtonFlourishSvg side="right" />
                  </div>

                  <EntryDividerLotusSvg />

                  <div className="entry-switch-footer">
                    <div className="entry-switch-row">
                      <LobbyUsersSvg />
                      <span>
                        {entryMode === 'join' ? 'Need a new table?' : 'Already have a room code?'}
                      </span>
                      <button
                        type="button"
                        className="home-entry-switch"
                        onClick={() => openEntry(entryMode === 'join' ? 'create' : 'join')}
                      >
                        {entryMode === 'join' ? 'Create a room' : 'Join a room'}
                      </button>
                    </div>
                    <span className="entry-bottom-rule" aria-hidden="true" />
                  </div>
                </div>
              </div>
            </Modal>

            <InfoSheetModal
              infoSheet={infoSheet}
              infoTitle={infoTitle}
              onClose={() => setInfoSheet(null)}
              sessionId={sessionId}
              name={name}
              setName={setName}
              avatarId={avatarId}
              setAvatarId={setAvatarId}
              profileDisplayName={profileDisplayName}
              profileLevel={profileLevel}
              profileXp={profileXp}
              profileXpPct={profileXpPct}
              leaderboard={leaderboard}
              myStats={myStats}
              accountType={accountType}
              accountProfile={accountProfile}
              authLoading={authLoading}
              onGoogleSignIn={() => void handleGoogleSignIn()}
              onLogout={() => void handleLogout()}
              saveProfile={saveProfile}
              achievements={achievements}
              dailyQuests={dailyQuests}
              claimingQuestKey={claimingQuestKey}
              claimDailyQuest={claimDailyQuest}
              matchHistory={matchHistory}
              reducedMotion={reducedMotion}
            />

            <AccountLinkModal
              conflict={linkConflict}
              busy={linkBusy}
              error={linkError}
              onChooseDecision={handleResolveAccountLink}
              onCancel={handleCancelAccountLink}
            />

            {renderModals()}
          </main>
          <AppFooter />
        </GameBackground>
      );
    }

    // =========================================================================
    // VIEW 2: PRIVATE WAITING ROOM / LOBBY
    // =========================================================================
    if (snapshot.status === 'lobby') {
      const resolvedLobbyRules = resolveGameRules(snapshot.rules);
      const lobbyBoardSize = resolveBoardSize(snapshot.rules?.boardSize, snapshot.players);
      const teamLabel = lobbyBoardSize === 6 ? '3v3' : lobbyBoardSize === 8 ? '4v4' : '2v2';
      const needExactForTeam =
        resolvedLobbyRules.mode === 'team' && snapshot.players.length !== lobbyBoardSize;
      const startDisabled =
        starting ||
        snapshot.host !== sessionId ||
        snapshot.players.length < 2 ||
        snapshot.players.length > lobbyBoardSize ||
        needExactForTeam ||
        snapshot.players.some((p) => !p.connected);
      const rules = normalizeRules(snapshot.rules);
      const isLobbyHost = snapshot.host === sessionId;

      return (
        <GameBackground>
          <main
            className={`lobby-page-root ${reducedMotion ? 'reduced-motion' : ''} ${resolvedLobbyRules.mode === 'team' ? 'is-team-mode' : ''
              }`}
            data-board-size={lobbyBoardSize}
            data-board-theme={boardTheme}
            data-pawn-skin={pawnSkin}
          >
            <LobbyPalaceBackdrop boardTheme={boardTheme} />
            {renderHeader()}
            <div className="lobby-container">
              <div className="lobby-jharokha-shell">
                <LobbyJharokhaFrame />
                <div className="lobby-jharokha-content">
                  <div className="lobby-head-card">
                    <div className="lobby-head-info">
                      <span className="hero-eyebrow">Private Game Lobby</span>
                      <div className="room-code-tag">ROOM #{snapshot.roomCode}</div>
                      <p className="hero-lede">
                        Invite friends or fill open seats with Chakra AI bots to play right away.
                      </p>
                    </div>
                    <div className="room-actions">
                      <button ref={copyInviteBtnRef} type="button" className="lobby-pill-action-btn" onClick={copyInvite}>
                        <LobbyClipboardSvg />
                        <D3CrossfadeText text={copiedInvite ? 'Invite Copied ✓' : 'Copy Invite'} durationMs={180} reducedMotion={reducedMotion} />
                      </button>
                      <button ref={copyCodeBtnRef} type="button" className="lobby-pill-action-btn" onClick={copyCode}>
                        <LobbyCodeTagSvg />
                        <D3CrossfadeText text={copiedCode ? 'Code Copied ✓' : 'Copy Code'} durationMs={180} reducedMotion={reducedMotion} />
                      </button>
                      <button
                        type="button"
                        className="lobby-pill-action-btn"
                        onClick={() => setShareModalOpen(true)}
                      >
                        <LobbyQrSvg />
                        <span>QR Code</span>
                      </button>
                    </div>
                  </div>

                  {/* Mobile Segmented Tabs (Table & Seats vs Rules & Style) */}
                  <D3RubberGroup
                    activeKey={mobileLobbyTab}
                    className="lobby-mobile-tabs"
                    reducedMotion={reducedMotion}
                    role="tablist"
                    aria-label="Lobby sections"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mobileLobbyTab === 'table'}
                      className={`lobby-mobile-tab ${mobileLobbyTab === 'table' ? 'is-active' : ''}`}
                      onClick={() => setMobileLobbyTab('table')}
                    >
                      Seats ({snapshot.players.length}/{lobbyBoardSize})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mobileLobbyTab === 'rules'}
                      className={`lobby-mobile-tab ${mobileLobbyTab === 'rules' ? 'is-active' : ''}`}
                      onClick={() => setMobileLobbyTab('rules')}
                    >
                      Rules &amp; Style · {turnSeconds}s
                    </button>
                  </D3RubberGroup>

                  <div className={`lobby-panel-table ${mobileLobbyTab === 'table' ? 'is-mobile-active' : 'is-mobile-hidden'}`}>
                  {/* Game Format & Board Size Switcher */}
                  <D3RubberGroup
                    activeKey={resolvedLobbyRules.mode}
                    className="lobby-mode-strip"
                    reducedMotion={reducedMotion}
                    role="group"
                    aria-label="Game format"
                  >
                    <button
                      type="button"
                      className={`lobby-mode-pill ${resolvedLobbyRules.mode === 'classic' ? 'is-active' : ''}`}
                      disabled={!isLobbyHost}
                      onClick={() => updateRules({ ...rules, mode: 'classic' })}
                    >
                      Classic<span className="lobby-mode-extra"> Ludo</span>
                    </button>
                    <button
                      type="button"
                      className={`lobby-mode-pill ${resolvedLobbyRules.mode === 'team' ? 'is-active' : ''}`}
                      disabled={!isLobbyHost}
                      onClick={() => updateRules({ ...rules, mode: 'team' })}
                    >
                      🛡️ Team {teamLabel}
                      <span className="lobby-mode-extra">
                        {lobbyBoardSize === 4 ? ' (R+Y vs G+B)' : ` (${lobbyBoardSize}P)`}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`lobby-mode-pill ${resolvedLobbyRules.mode === 'blitz' ? 'is-active' : ''}`}
                      disabled={!isLobbyHost}
                      onClick={() => updateRules({ ...rules, mode: 'blitz' })}
                    >
                      ⚡ 5-Min<span className="lobby-mode-extra"> Royal</span> Blitz
                    </button>
                  </D3RubberGroup>

                  <D3RubberGroup
                    activeKey={lobbyBoardSize}
                    className="lobby-mode-strip is-board-size-strip"
                    reducedMotion={reducedMotion}
                    role="group"
                    aria-label="Board size"
                  >
                    {([4, 6, 8] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        className={`lobby-mode-pill ${lobbyBoardSize === sz ? 'is-active' : ''}`}
                        disabled={!isLobbyHost || snapshot.players.length > sz}
                        title={
                          snapshot.players.length > sz
                            ? `Too many players seated (${snapshot.players.length}) for ${sz}-player board`
                            : `${sz}-Player Board`
                        }
                        onClick={() => updateRules({ ...rules, boardSize: sz })}
                      >
                        {sz === 4 ? '4P Classic' : sz === 6 ? '6P Hex' : '8P Oct'}
                      </button>
                    ))}
                  </D3RubberGroup>

                  {isLobbyHost && swapSourceSeat !== null && (() => {
                    const sourcePlayer = snapshot.players.find((p) => p.seat === swapSourceSeat);
                    return (
                      <div className="lobby-swap-hint" role="status">
                        <span>
                          Swapping <strong>{sourcePlayer ? sourcePlayer.name : `Seat ${swapSourceSeat + 1}`}</strong> — tap any other seat card to swap, or
                        </span>
                        <button
                          type="button"
                          className="lobby-swap-cancel-btn"
                          onClick={() => setSwapSourceSeat(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    );
                  })()}

                  {/* Player Slots in Midnight Palace Jharokha Layout */}
                  <div className={`slots-grid slots-grid-${lobbyBoardSize}`}>
                    {Array.from({ length: lobbyBoardSize }, (_, seat) => seat).map((seat) => {
                      const player = snapshot.players.find((p) => p.seat === seat);
                      const isHostSeat = !!player && player.id === snapshot.host;
                      const isSwapSource = isLobbyHost && swapSourceSeat === seat;
                      const isSwapTarget = isLobbyHost && swapSourceSeat !== null && swapSourceSeat !== seat;
                      return (
                        <div
                          key={`${seat}-${player?.id || 'vacant'}`}
                          data-seat-color={SEAT_COLOR_ORDER[seat] || 'blue'}
                          className={`royal-slot-card master-slot-card winter-cap-host ${player ? 'occupied lobby-seat-arrive' : 'vacant is-invite-clickable'
                            } ${isSwapSource ? 'is-swap-source' : ''} ${isSwapTarget ? 'is-swap-target' : ''}`}
                          onClick={
                            isSwapTarget
                              ? () => swapSeats(swapSourceSeat!, seat)
                              : isSwapSource
                                ? () => setSwapSourceSeat(null)
                                : !player
                                  ? () => setShareModalOpen(true)
                                  : undefined
                          }
                        >
                          <WinterSnowCap variant="bar" />
                          <LobbySlotMandalaSvg />
                          {player ? (
                            <div className="lobby-seat-avatar-wrap">
                              <PlayerAvatar
                                seat={seat}
                                name={player.name}
                                avatarId={player.avatarId}
                                size={50}
                                isHost={false}
                              />
                              <span
                                className={`lobby-seat-pawn-badge skin-${pawnSkin}`}
                                title={`${PAWN_SKIN_OPTIONS.find((s) => s.id === pawnSkin)?.label || 'Pawn'} finish`}
                                aria-hidden="true"
                              >
                                <VictoryMughalPawnSvg
                                  color={SEAT_COLOR_ORDER[seat] || 'blue'}
                                  uid={`lobby-seat-${seat}`}
                                />
                              </span>
                            </div>
                          ) : (
                            <div className="slot-empty-avatar" aria-hidden="true">
                              <span>{isSwapTarget ? '⇄' : '+'}</span>
                            </div>
                          )}
                          <div className="slot-info">
                            <span className="slot-name">
                              <span className="slot-name-text">
                                {player ? (
                                  <>
                                    {player.name}
                                    {player.id === sessionId ? ' (You)' : ''}
                                  </>
                                ) : (
                                  <>
                                    Seat {seat + 1}
                                    <span className="lobby-slot-desktop-extra"> (Available)</span>
                                  </>
                                )}
                              </span>
                              {resolvedLobbyRules.mode === 'team' && (
                                <span className={`lobby-team-badge team-${teamOf(seat as PlayerIndex)}`}>
                                  {teamOf(seat as PlayerIndex) === 0 ? 'Team Gold' : 'Team Emerald'}
                                </span>
                              )}
                              {player?.isBot && <span className="lobby-ai-badge">AI</span>}
                              {isHostSeat && <LobbyCrownSvg />}
                            </span>
                            <span className="slot-status">
                              {player ? (
                                <>
                                  <span
                                    className={`lobby-status-dot ${player.connected ? 'is-online' : 'is-reconnecting'
                                      }`}
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {isSwapSource ? (
                                      'Selected for swap — tap another seat'
                                    ) : isSwapTarget ? (
                                      'Tap card or ⇄ to swap here'
                                    ) : player.isBot ? (
                                      `AI (${(player.botDifficulty || lobbyBotDifficulty).replace(/^[a-z]/, (c) => c.toUpperCase())}) · Ready`
                                    ) : (
                                      <>
                                        {isHostSeat ? 'Host · ' : ''}
                                        {player.connected ? (
                                          <>
                                            Online<span className="lobby-slot-desktop-extra"> &amp; Ready</span>
                                          </>
                                        ) : (
                                          'Reconnecting'
                                        )}
                                      </>
                                    )}
                                  </span>
                                </>
                              ) : isSwapTarget ? (
                                'Tap to move here'
                              ) : (
                                <>
                                  Tap <span className="lobby-slot-desktop-extra">Invite Link </span>to invite
                                  <span className="lobby-slot-desktop-extra"> friends</span>
                                </>
                              )}
                            </span>
                          </div>
                          {isLobbyHost && player && (
                            <div className="lobby-slot-actions">
                              <button
                                type="button"
                                className={`lobby-slot-swap-btn ${isSwapSource ? 'is-active' : ''} ${isSwapTarget ? 'is-target' : ''}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isSwapTarget) swapSeats(swapSourceSeat!, seat);
                                  else setSwapSourceSeat(isSwapSource ? null : seat);
                                }}
                                aria-label={
                                  isSwapSource
                                    ? `Cancel seat swap for ${player.name}`
                                    : isSwapTarget
                                      ? `Swap with ${player.name}`
                                      : `Swap ${player.name}'s seat`
                                }
                                title={
                                  isSwapSource
                                    ? 'Cancel swap'
                                    : isSwapTarget
                                      ? `Swap with ${player.name}`
                                      : 'Swap seat'
                                }
                              >
                                ⇄
                              </button>
                              {!isHostSeat && player.id !== sessionId && (
                                <button
                                  type="button"
                                  className={`lobby-bot-remove-btn ${player.isBot ? '' : 'is-kick-human'}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (player.isBot) removeBot(player.id);
                                    else kickPlayer(player.id);
                                  }}
                                  aria-label={player.isBot ? `Remove ${player.name}` : `Kick ${player.name}`}
                                  title={player.isBot ? `Remove ${player.name}` : `Kick ${player.name} from lobby`}
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {isLobbyHost && (snapshot.players.length < lobbyBoardSize || snapshot.players.some((p) => p.isBot)) && (
                    <div className="lobby-ai-actions">
                      <D3RubberGroup
                        activeKey={lobbyBotDifficulty}
                        className="lobby-ai-difficulty-bar"
                        pillClassName="is-cool"
                        reducedMotion={reducedMotion}
                        role="group"
                        aria-label="AI difficulty"
                      >
                        <span className="lobby-ai-diff-label">AI:</span>
                        {(['casual', 'balanced', 'hunter'] as const).map((diff) => (
                          <button
                            key={diff}
                            type="button"
                            className={`lobby-ai-diff-btn ${lobbyBotDifficulty === diff ? 'is-active' : ''}`}
                            onClick={() => updateLobbyBotDifficulty(diff)}
                          >
                            {diff === 'casual' ? 'Casual' : diff === 'balanced' ? 'Balanced' : 'Hunter'}
                          </button>
                        ))}
                      </D3RubberGroup>
                      {snapshot.players.length < lobbyBoardSize && (
                        <div className="lobby-ai-btn-group">
                          <button type="button" className="lobby-ai-pill-btn" onClick={addBot}>
                            + Add AI Bot
                          </button>
                          {snapshot.players.length < lobbyBoardSize - 1 && (
                            <button type="button" className="lobby-ai-pill-btn" onClick={fillBots}>
                              Fill Seats with AI
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {message && (
                    <p
                      className={`lobby-message text-amber-400 text-xs text-center ${
                        message === 'Room created. Invite friends to join.' ? 'is-routine-info' : ''
                      }`}
                    >
                      {message}
                    </p>
                  )}
                  </div>

                  <div className={`lobby-panel-rules ${mobileLobbyTab === 'rules' ? 'is-mobile-active' : 'is-mobile-hidden'}`}>
                  {/* House Rules toggles for the table */}
                  <div className="lobby-rules-bar" role="group" aria-label="House rules">
                    <span className="lobby-rules-label">House Rules</span>
                    <button
                      type="button"
                      className={`lobby-rule-chip ${rules.quickStart ? 'is-active' : ''}`}
                      aria-pressed={rules.quickStart}
                      disabled={!isLobbyHost}
                      onClick={() => updateRules({ ...rules, quickStart: !rules.quickStart })}
                      title="Each player starts with 1 pawn already deployed on their start cell"
                    >
                      ⚡ Quick Start
                    </button>
                    <button
                      type="button"
                      className={`lobby-rule-chip ${rules.strictThreeSixes ? 'is-active' : ''}`}
                      aria-pressed={rules.strictThreeSixes}
                      disabled={!isLobbyHost}
                      onClick={() => updateRules({ ...rules, strictThreeSixes: !rules.strictThreeSixes })}
                      title="Rolling three consecutive 6s forfeits your turn"
                    >
                      🎲 Strict 3 Sixes
                    </button>
                    <button
                      type="button"
                      className={`lobby-rule-chip ${rules.captureToEnterHome ? 'is-active' : ''}`}
                      aria-pressed={rules.captureToEnterHome}
                      disabled={!isLobbyHost}
                      onClick={() => updateRules({ ...rules, captureToEnterHome: !rules.captureToEnterHome })}
                      title="Players must capture at least one opponent pawn before entering the home lane"
                    >
                      ⚔️ Capture to Home
                    </button>
                    <button
                      type="button"
                      className={`lobby-rule-chip ${resolvedLobbyRules.deployOnOneOrSix ? 'is-active' : ''}`}
                      aria-pressed={resolvedLobbyRules.deployOnOneOrSix}
                      disabled={!isLobbyHost}
                      onClick={() => updateRules({ ...rules, deployOnOneOrSix: !resolvedLobbyRules.deployOnOneOrSix })}
                      title="Allow deploying a pawn onto the board on either 1 or 6"
                    >
                      1️⃣ Deploy 1 or 6
                    </button>
                    <button
                      type="button"
                      className={`lobby-rule-chip ${resolvedLobbyRules.pairFortress ? 'is-active' : ''}`}
                      aria-pressed={resolvedLobbyRules.pairFortress}
                      disabled={!isLobbyHost}
                      onClick={() => updateRules({ ...rules, pairFortress: !resolvedLobbyRules.pairFortress })}
                      title="Two allied pawns stacked on a track cell form a shield against captures"
                    >
                      🛡️ Pair Fortress
                    </button>
                    <button
                      type="button"
                      className={`lobby-rule-chip ${resolvedLobbyRules.homeBonusRoll ? 'is-active' : ''}`}
                      aria-pressed={resolvedLobbyRules.homeBonusRoll}
                      disabled={!isLobbyHost}
                      onClick={() => updateRules({ ...rules, homeBonusRoll: !resolvedLobbyRules.homeBonusRoll })}
                      title="Grant a bonus roll when a pawn reaches the center crown"
                    >
                      👑 Home Bonus
                    </button>
                    <button
                      type="button"
                      className={`lobby-rule-chip ${resolvedLobbyRules.pitySixThreshold > 0 ? 'is-active' : ''}`}
                      aria-pressed={resolvedLobbyRules.pitySixThreshold > 0}
                      disabled={!isLobbyHost}
                      onClick={() =>
                        updateRules({
                          ...rules,
                          pitySixThreshold: resolvedLobbyRules.pitySixThreshold > 0 ? 0 : 5,
                        })
                      }
                      title="Guarantee a 6 after 5 consecutive missed rolls while all pawns are stuck in yard"
                    >
                      🌟 Pity 6
                    </button>
                  </div>

                  {/* Turn clock — the host picks it here so a table can play relaxed. */}
                  <div className="lobby-turn-clock">
                    <span className="lobby-turn-clock-head">
                      <LobbyHourglassSvg />
                      <span className="lobby-turn-clock-label">TURN CLOCK</span>
                    </span>
                    <D3RubberGroup
                      activeKey={turnSeconds}
                      className="lobby-turn-clock-options"
                      reducedMotion={reducedMotion}
                      role="group"
                      aria-label="Turn time limit"
                    >
                      {TURN_DURATION_OPTIONS.map((seconds) => {
                        const isActive = turnSeconds === seconds;
                        return (
                          <button
                            key={seconds}
                            type="button"
                            className={`lobby-turn-option ${isActive ? 'is-active' : ''}`}
                            aria-pressed={isActive}
                            disabled={snapshot.host !== sessionId}
                            onClick={() => {
                              socket.emit(
                                'set_turn_duration',
                                { roomCode: snapshot.roomCode, seconds },
                                (result: any) => {
                                  if (result?.state) setSnapshot(result.state);
                                  if (!result?.ok) {
                                    setMessage(result?.error || 'Could not change the turn clock');
                                  }
                                }
                              );
                            }}
                          >
                            {seconds}s
                          </button>
                        );
                      })}
                    </D3RubberGroup>
                    <span className="lobby-turn-clock-hint">
                      {snapshot.host === sessionId
                        ? 'Seconds per turn before it auto-passes'
                        : 'The host sets the turn clock'}
                    </span>
                  </div>

                  {/* Live Board Material & Pawn Skin Swatches */}
                  <div className="lobby-style-strip" role="group" aria-label="Table visual style">
                    <div className="lobby-style-group">
                      <span className="lobby-style-label">TABLE</span>
                      <D3RubberGroup
                        activeKey={boardTheme}
                        className="lobby-style-options"
                        pillClassName="is-lobby-chip"
                        reducedMotion={reducedMotion}
                      >
                        {BOARD_THEME_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`lobby-style-chip ${boardTheme === opt.id ? 'is-active' : ''}`}
                            aria-pressed={boardTheme === opt.id}
                            onClick={() => changeBoardTheme(opt.id)}
                            title={`Board Theme: ${opt.label}`}
                          >
                            <span className="lobby-style-swatch" style={{ backgroundColor: opt.swatch }} aria-hidden="true" />
                            <span>{opt.label}</span>
                          </button>
                        ))}
                      </D3RubberGroup>
                    </div>
                    <div className="lobby-style-group">
                      <span className="lobby-style-label">PAWNS</span>
                      <D3RubberGroup
                        activeKey={pawnSkin}
                        className="lobby-style-options"
                        pillClassName="is-lobby-chip"
                        reducedMotion={reducedMotion}
                      >
                        {PAWN_SKIN_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`lobby-style-chip ${pawnSkin === opt.id ? 'is-active' : ''}`}
                            aria-pressed={pawnSkin === opt.id}
                            onClick={() => changePawnSkin(opt.id)}
                            title={`Pawn Finish: ${opt.label}`}
                          >
                            <span className="lobby-style-swatch is-pawn" style={{ backgroundColor: opt.swatch }} aria-hidden="true" />
                            <span>{opt.label}</span>
                          </button>
                        ))}
                      </D3RubberGroup>
                    </div>
                  </div>
                  </div>

                  <div className="lobby-footer-bar">
                    <span className="lobby-seats-count">
                      <LobbyUsersSvg />
                      <span>
                        {snapshot.players.length}/{lobbyBoardSize} Players ·{' '}
                        {snapshot.players.filter((p) => p.connected).length} Connected
                      </span>
                    </span>
                    <div className="lobby-footer-actions">
                      <div className="lobby-start-ornament-group">
                        <LobbyButtonFlourishSvg side="left" />
                        <button
                          type="button"
                          className="lobby-start-btn winter-cap-host"
                          onClick={start}
                          disabled={startDisabled}
                        >
                          <WinterSnowCap variant="pill" />
                          <LobbyPlaySvg />
                          <span>
                            {starting
                              ? 'Starting match…'
                              : snapshot.host === sessionId
                                ? needExactForTeam
                                  ? `Team ${teamLabel} needs ${lobbyBoardSize} (${snapshot.players.length}/${lobbyBoardSize})`
                                  : snapshot.players.length >= 2
                                    ? `Start game (${snapshot.players.length} Players)`
                                    : 'Start game (min 2 players)'
                                : 'Waiting for Host to start…'}
                          </span>
                        </button>
                        <LobbyButtonFlourishSvg side="right" />
                      </div>
                      <button type="button" className="lobby-leave-btn winter-cap-host" onClick={leave}>
                        <WinterSnowCap variant="pill" />
                        <LobbyLeaveSvg />
                        <span>Leave Lobby</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <AppFooter />
            {renderModals()}
          </main>
        </GameBackground>
      );
    }

    // =========================================================================
    // VIEW 3: MATCH COMPLETE / VICTORY PODIUM
    // =========================================================================
    if (snapshot.status === 'finished') {
      const victoryPlayers = snapshot.players.map((p) => ({
        id: p.id,
        name: p.name,
        avatarId: p.avatarId,
        isBot: p.isBot,
        color: p.color,
        seat: p.seat,
        tokensHome: snapshot.tokens[p.seat]?.filter((t) => t.kind === 'home' && t.progress === 6).length || 0,
      }));

      return (
        <main
          className={`victory-page-root ${reducedMotion ? 'reduced-motion' : ''}`}
          data-board-theme={boardTheme}
        >
          {renderHeader()}
          <React.Suspense fallback={<div className="skeleton-stage skeleton-shimmer" style={{ minHeight: 360 }} />}>
            <VictoryPodium
              roomCode={snapshot.roomCode}
              winnerSeat={snapshot.winner ?? 0}
              rankings={snapshot.rankings || []}
              players={victoryPlayers}
              sessionId={sessionId}
              hostId={snapshot.host}
              rematching={rematching}
              rematchReadyIds={snapshot.rematchReadyIds || []}
              message={message}
              stats={snapshot.matchStats ?? null}
              mode={resolveGameRules(snapshot.rules).mode}
              winningTeam={snapshot.winningTeam ?? null}
              scores={snapshot.scores}
              awards={snapshot.awards}
              boardTheme={boardTheme}
              onRematch={rematch}
              onToggleReady={toggleRematchReady}
              onLeave={leave}
              onShare={() => setShareModalOpen(true)}
            />
          </React.Suspense>
          <AppFooter />
          {renderModals()}
        </main>
      );
    }

    // =========================================================================
    // VIEW 4: ACTIVE 2D GAME ARENA (DIRECT MATCH SCREENSHOT RECREATION)
    // =========================================================================
    const displayDiceValue = rolling ? lastDice : (snapshot.dice ?? lastDice);

    const recentNotice =
      snapshot.lastNotice && Date.now() - snapshot.lastNotice.timestamp < 6000 ? snapshot.lastNotice : null;
    let turnPhase: TurnPhase = 'waiting';
    let turnNoticeMessage: string | null = null;
    if (isMyTurn) {
      if (snapshot.dice === null) {
        turnPhase = recentNotice?.type === 'extra_turn' ? 'extra' : 'roll';
      } else if (legal.length > 0) {
        turnPhase = 'select';
      } else {
        turnPhase = 'passed';
      }
    } else if (
      recentNotice?.type === 'extra_turn' &&
      recentNotice.seat === snapshot.currentPlayer &&
      snapshot.dice === null
    ) {
      turnPhase = 'extra';
    } else if (
      recentNotice &&
      (recentNotice.type === 'timeout' ||
        recentNotice.type === 'auto_pass' ||
        recentNotice.type === 'three_sixes' ||
        recentNotice.type === 'auto_move' ||
        recentNotice.type === 'pity_six' ||
        recentNotice.type === 'blitz_end')
    ) {
      turnPhase = 'notice';
      turnNoticeMessage = recentNotice.message;
    }

    // Empty seats are surfaced once on the room bar, and that pill opens the
    // invite sheet that fills them.
    const matchBoardSize = resolveBoardSize(snapshot.rules?.boardSize, snapshot.players);
    const matchTeamLabel = matchBoardSize === 6 ? '3v3' : matchBoardSize === 8 ? '4v4' : '2v2';
    const seatsLeft = Math.max(0, matchBoardSize - snapshot.players.length);
    const resolvedMatchRules = resolveGameRules(snapshot.rules);
    const activeSeatTokens = snapshot.tokens[snapshot.currentPlayer] || [];
    const streakCue: { mode: 'sixes' | 'pity'; count: number; max: number } | null =
      resolvedMatchRules.strictThreeSixes && (snapshot.consecutiveSixes ?? 0) > 0
        ? { mode: 'sixes', count: Math.min(3, snapshot.consecutiveSixes ?? 0), max: 3 }
        : resolvedMatchRules.pitySixThreshold > 0 &&
          (snapshot.deadRolls?.[snapshot.currentPlayer] ?? 0) > 0 &&
          activeSeatTokens.every((t) => t.kind === 'base')
          ? {
            mode: 'pity',
            count: Math.min(resolvedMatchRules.pitySixThreshold, snapshot.deadRolls?.[snapshot.currentPlayer] ?? 0),
            max: resolvedMatchRules.pitySixThreshold,
          }
          : null;
    const isUrgentTurn = turnTimeLeft > 0 && turnTimeLeft <= 5;

    return (
      <GameBackground dimmed>
        <main
          data-active-seat={activePlayer?.color || 'gold'}
          data-board-size={matchBoardSize}
          data-board-theme={boardTheme}
          data-urgent-turn={isUrgentTurn ? 'true' : 'false'}
          className={`game-screen-main match-palace-screen ${reducedMotion ? 'reduced-motion' : ''}`}
        >
          <MatchPalaceBackdrop boardTheme={boardTheme} />
          {renderStatusBanners()}

          <div className="game-screen-wrapper match-palace-shell">
            <div className="sr-only" aria-live="polite" aria-atomic="true">
              {turnAnnouncement}
            </div>

            <div className="game-main-stage match-palace-grid">
              {/* Desktop Left Rail: Crest + Room Card + 4-Seat Telemetry Cards */}
              {isDesktop && (
                <aside className="match-left-rail desktop-only" aria-label="Room and players">
                  <MatchBrandHeaderSvg />

                  <RoomInfoBar
                    roomCode={snapshot.roomCode}
                    playerCount={snapshot.players.length}
                    maxPlayers={matchBoardSize}
                    latency={latency}
                    copied={copiedCode}
                    onCopy={handleCopyCode}
                    openSeats={seatsLeft}
                    onInvite={handleOpenShare}
                  />

                  <div className="match-rules-bar">
                    <button
                      type="button"
                      className={`match-rules-toggle ${rulesExpanded ? 'is-open' : ''}`}
                      onClick={() => setRulesExpanded((prev) => !prev)}
                      aria-expanded={rulesExpanded}
                      title="Inspect active house rules"
                    >
                      <span className="match-rules-summary">
                        {activeRulePills.length > 0
                          ? `Rules: ${activeRulePills.slice(0, 2).join(' · ')}${activeRulePills.length > 2 ? ` +${activeRulePills.length - 2}` : ''}`
                          : `Classic Rules · ${turnSeconds}s`}
                      </span>
                      {activeRulePills.length > 0 && (
                        <span className="match-rules-caret" aria-hidden="true">
                          {rulesExpanded ? '▴' : '▾'}
                        </span>
                      )}
                    </button>
                    {rulesExpanded && activeRulePills.length > 0 && (
                      <div className="match-rules-chips">
                        {activeRulePills.map((pill) => (
                          <span key={pill} className="match-rule-chip">
                            {pill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="telemetry-section match-telemetry-stack">
                    <div className="telemetry-section-head">
                      <span className="hero-eyebrow">PLAYERS</span>
                      <span>
                        {snapshot.players.length}/{matchBoardSize} ACTIVE
                      </span>
                    </div>

                    <div className="telemetry-list">
                      {Array.from({ length: matchBoardSize }, (_, seatIdx) => seatIdx).map((seatIdx) => {
                        const p = snapshot.players.find((pl) => pl.seat === seatIdx);
                        if (!p) {
                          return (
                            <VacantSeatCard
                              key={`vacant-${seatIdx}`}
                              seat={seatIdx}
                              onInvite={handleOpenShare}
                            />
                          );
                        }
                        const isActive = p.seat === snapshot.currentPlayer;
                        const captorSeat = snapshot.lastCapturedBy?.[p.seat] ?? null;
                        const captor = captorSeat !== null ? snapshot.players.find((pl) => pl.seat === captorSeat) : undefined;
                        return (
                          <PlayerTelemetryCard
                            key={p.id}
                            player={p}
                            isLocal={p.id === sessionId}
                            isHost={p.id === snapshot.host}
                            isActiveTurn={isActive}
                            dice={snapshot.dice}
                            tokens={snapshot.tokens[p.seat] || []}
                            turnTimeLeft={isActive ? turnTimeLeft : 0}
                            turnMaxSeconds={turnSeconds}
                            reaction={seatReactions[p.seat]}
                            captor={captor}
                            isRevengeTarget={isMyTurn && localSeat >= 0 && snapshot.lastCapturedBy?.[localSeat] === p.seat}
                          />
                        );
                      })}
                    </div>
                  </div>
                </aside>
              )}

              {/* Center Stage: Mobile Ribbon + Ornate Framed 15x15 Board + Mobile Dock */}
              <div className="board-column match-center-board">
                {!isDesktop && (
                  <MobilePlayerRibbon
                    players={snapshot.players}
                    currentPlayer={snapshot.currentPlayer}
                    localSeat={localSeat}
                    tokens={snapshot.tokens}
                    turnTimeLeft={turnTimeLeft}
                    turnMaxSeconds={turnSeconds}
                    expanded={ribbonExpanded}
                    onToggleExpanded={handleToggleRibbon}
                    seatReactions={seatReactions}
                    lastCapturedBy={snapshot.lastCapturedBy}
                  />
                )}

                {isSpectating && (
                  <div className="match-spectator-pill" role="status">
                    <span>👁️ Spectating Live Match</span>
                    {typeof snapshot.spectatorCount === 'number' && snapshot.spectatorCount > 1 && (
                      <span>· {snapshot.spectatorCount} watching</span>
                    )}
                  </div>
                )}

                {!isSpectating && typeof snapshot.spectatorCount === 'number' && snapshot.spectatorCount > 0 && (
                  <div className="match-spectator-pill match-spectator-pill--viewers" role="status" aria-live="polite">
                    <span>👁️ {snapshot.spectatorCount} watching</span>
                  </div>
                )}

                {localSeat >= 0 && snapshot.autopilotSeats?.[localSeat] && (
                  <div className="match-afk-banner" role="alert">
                    <span>🤖 AI Autopilot active due to AFK timeouts</span>
                    <button type="button" className="match-afk-resume-btn" onClick={resumeFromAfk}>
                      I&apos;m Back
                    </button>
                  </div>
                )}

                {resolveGameRules(snapshot.rules).mode === 'blitz' && (
                  <BlitzTimerStrip
                    blitzEndsAt={snapshot.blitzEndsAt}
                    serverNow={snapshot.serverNow}
                    players={snapshot.players}
                    scores={snapshot.scores}
                  />
                )}

                {resolveGameRules(snapshot.rules).mode === 'team' && (
                  <div className="match-mode-hud-strip" role="status" aria-label={`Team ${matchTeamLabel} status`}>
                    <span>
                      🛡️ Team {matchTeamLabel} ·{' '}
                      {matchBoardSize === 4
                        ? 'Gold (Red+Yellow) vs Emerald (Green+Blue)'
                        : matchBoardSize === 6
                          ? 'Gold (Seats 1,3,5) vs Emerald (Seats 2,4,6)'
                          : 'Gold (Seats 1,3,5,7) vs Emerald (Seats 2,4,6,8)'}
                    </span>
                    {isMyTurn && actionSeat !== localSeat && actionSeat >= 0 && (
                      <strong>· Partner Assist Active!</strong>
                    )}
                  </div>
                )}

                <div className="game-board-container">
                  {matchRibbon && (
                    <div
                      key={matchRibbon.id}
                      className={`match-event-ribbon is-${matchRibbon.tone}`}
                      role="status"
                      aria-live="polite"
                    >
                      <strong>{matchRibbon.title}</strong>
                      <span>{matchRibbon.subtitle}</span>
                    </div>
                  )}
                  <React.Suspense fallback={<div className="skeleton-board skeleton-shimmer" />}>
                    <Board2D
                      players={snapshot.players}
                      tokens={snapshot.tokens}
                      currentPlayer={snapshot.currentPlayer}
                      localSeat={localSeat}
                      actionSeat={isMyTurn ? actionSeat : localSeat}
                      dice={snapshot.dice}
                      diceDisplay={displayDiceValue}
                      legal={legal}
                      isMoving={isMoving}
                      onTokenClick={handleTokenClick}
                      reducedMotion={reducedMotion}
                      showCaptureHints={captureHints}
                      rules={snapshot.rules}
                      capturedSeats={snapshot.capturedSeats}
                      lastCapturedBy={snapshot.lastCapturedBy}
                      lastCaptureTag={snapshot.lastNotice?.captureTag ?? null}
                      boardTheme={boardTheme}
                      pawnSkin={pawnSkin}
                      impactShake={impactShake}
                      boardTilt3D={boardTilt3D}
                    />
                  </React.Suspense>
                </div>

                {!isDesktop && (
                  <div className="board-under-rail">
                    {/* Landscape keeps player identity visible when ribbon hides */}
                    <div className="landscape-seat-strip" aria-label="Players and progress">
                      {snapshot.players.map((p) => {
                        const home = (snapshot.tokens[p.seat] || []).filter(
                          (t) => t.kind === 'home' && t.progress >= 6
                        ).length;
                        return (
                          <div
                            key={p.id}
                            className={`landscape-seat ${p.seat === snapshot.currentPlayer ? 'is-active' : ''} ${!p.connected ? 'is-offline' : ''
                              }`}
                          >
                            <PlayerAvatar
                              seat={p.seat}
                              name={p.name}
                              avatarId={p.avatarId}
                              size={24}
                              isHost={p.id === snapshot.host}
                            />
                            <span className="landscape-seat-name">{p.name}</span>
                            <span className="landscape-seat-home">{home}/4</span>
                          </div>
                        );
                      })}
                    </div>

                    <TurnIndicatorBar
                      playerName={activePlayer?.name || 'Player'}
                      seat={snapshot.currentPlayer}
                      isMyTurn={isMyTurn}
                      timeLeft={turnTimeLeft}
                      maxTime={turnSeconds}
                      diceValue={snapshot.dice}
                      hasLegalMoves={legal.length > 0}
                      phase={turnPhase}
                      reducedMotion={reducedMotion}
                      noticeMessage={
                        isMyTurn && actionSeat !== localSeat && actionSeat >= 0
                          ? "Partner Assist — tap your teammate's glowing pawn!"
                          : turnNoticeMessage
                      }
                    />

                    <MobileBottomDock
                      isMyTurn={isMyTurn}
                      dice={snapshot.dice}
                      displayDice={displayDiceValue}
                      rolling={rolling}
                      isMoving={isMoving}
                      turnTimeLeft={turnTimeLeft}
                      legal={legal}
                      tokens={snapshot.tokens}
                      localSeat={localSeat}
                      activePlayer={activePlayer}
                      activityNotice={activityNotice}
                      lastNotice={snapshot.lastNotice}
                      reducedMotion={reducedMotion}
                      streakCue={streakCue}
                      onRoll={handleRollDice}
                      onMoveToken={handleTokenClick}
                    />

                    {/* Mobile Bottom Action Bar matching the 3-4 pill strip at bottom */}
                    <div className="mobile-utility-dock header-controls" role="toolbar" aria-label="Match actions">
                      <button
                        type="button"
                        className="match-palace-icon-btn btn-feed winter-cap-host"
                        onClick={() => {
                          triggerHaptic('light');
                          setActivityFeedOpen((prev) => !prev);
                        }}
                        title="Match Activity Feed"
                        aria-label="Activity Feed"
                      >
                        <WinterSnowCap variant="icon" />
                        <MatchChatSvg />
                        {activityLog.length > 0 && (
                          <span className="activity-unread-badge">{activityLog.length}</span>
                        )}
                      </button>

                      <button
                        type="button"
                        className="match-palace-icon-btn btn-share winter-cap-host"
                        onClick={() => {
                          triggerHaptic('light');
                          setShareModalOpen(true);
                        }}
                        title="Share Room / QR"
                        aria-label="Share Room"
                      >
                        <WinterSnowCap variant="icon" />
                        <MatchInviteUsersSvg />
                      </button>

                      <button
                        type="button"
                        className="match-palace-icon-btn sound-toggle-btn winter-cap-host"
                        onClick={toggleSound}
                        title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
                        aria-label={isMuted ? 'Unmute' : 'Mute'}
                      >
                        <WinterSnowCap variant="icon" />
                        <SpeakerIcon muted={isMuted} />
                      </button>

                      <button
                        type="button"
                        className="match-palace-icon-btn btn-settings winter-cap-host"
                        onClick={() => {
                          triggerHaptic('light');
                          setSettingsModalOpen(true);
                        }}
                        title="Game Settings"
                        aria-label="Settings"
                      >
                        <WinterSnowCap variant="icon" />
                        <GearIcon />
                      </button>

                      <div className="reaction-tray-wrap">
                        <button
                          type="button"
                          className="match-palace-icon-btn btn-emote winter-cap-host"
                          onClick={() => {
                            triggerHaptic('light');
                            setReactionMenuOpen((prev) => !prev);
                          }}
                          title="Send table reaction"
                          aria-label="Send table reaction"
                          aria-expanded={reactionMenuOpen}
                        >
                          <WinterSnowCap variant="icon" />
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="9.5" />
                            <path d="M8.5 14.5c1 1.4 2.2 2 3.5 2s2.5-.6 3.5-2" />
                            <circle cx="9" cy="9.5" r="1" fill="currentColor" stroke="none" />
                            <circle cx="15" cy="9.5" r="1" fill="currentColor" stroke="none" />
                          </svg>
                        </button>
                        {reactionMenuOpen && (
                          <div className="match-reaction-popover" role="menu" aria-label="Table reactions">
                            {TABLE_REACTION_PRESETS.map((rx) => (
                              <button
                                key={rx.id}
                                type="button"
                                role="menuitem"
                                className="match-reaction-option"
                                onClick={() => sendReaction(rx.id)}
                              >
                                <span>{rx.emoji}</span>
                                <span>{rx.label}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {localMatchState && localUndoStack.length > 0 && localSeat >= 0 && (
                        <button
                          type="button"
                          className="match-palace-icon-btn"
                          onClick={undoLocalMove}
                          title="Undo last local move"
                          aria-label="Undo move"
                        >
                          ↩
                        </button>
                      )}

                      <button
                        type="button"
                        className="match-palace-icon-btn btn-header-exit winter-cap-host"
                        onClick={requestLeave}
                        title="Exit Match"
                        aria-label="Exit Table"
                      >
                        <WinterSnowCap variant="icon" />
                        <MatchExitDoorSvg />
                        <span>Exit</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Desktop Right Rail: Utility Icons + Turn Pill + Glowing Die + CTA + Quick Pills */}
              {isDesktop && (
                <aside className="match-right-rail side-panel desktop-only" aria-label="Turn and actions">
                  <div className="match-right-top-controls header-controls">
                    <button
                      type="button"
                      className="match-palace-icon-btn btn-feed winter-cap-host"
                      onClick={() => {
                        triggerHaptic('light');
                        setActivityFeedOpen((prev) => !prev);
                      }}
                      title="Match Activity Feed"
                      aria-label="Activity Feed"
                    >
                      <WinterSnowCap variant="icon" />
                      <MatchChatSvg />
                      {activityLog.length > 0 && (
                        <span className="activity-unread-badge">{activityLog.length}</span>
                      )}
                    </button>

                    <button
                      type="button"
                      className="match-palace-icon-btn btn-share winter-cap-host"
                      onClick={() => {
                        triggerHaptic('light');
                        setShareModalOpen(true);
                      }}
                      title="Share Room / Invite"
                      aria-label="Share Room"
                    >
                      <WinterSnowCap variant="icon" />
                      <MatchInviteUsersSvg />
                    </button>

                    <button
                      type="button"
                      className="match-palace-icon-btn sound-toggle-btn winter-cap-host"
                      onClick={toggleSound}
                      title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
                      aria-label={isMuted ? 'Unmute' : 'Mute'}
                    >
                      <WinterSnowCap variant="icon" />
                      <SpeakerIcon muted={isMuted} />
                    </button>

                    <button
                      type="button"
                      className="match-palace-icon-btn btn-settings winter-cap-host"
                      onClick={() => {
                        triggerHaptic('light');
                        setSettingsModalOpen(true);
                      }}
                      title="Game Settings"
                      aria-label="Settings"
                    >
                      <WinterSnowCap variant="icon" />
                      <GearIcon />
                    </button>

                    <div className="reaction-tray-wrap">
                      <button
                        type="button"
                        className="match-palace-icon-btn btn-emote winter-cap-host"
                        onClick={() => {
                          triggerHaptic('light');
                          setReactionMenuOpen((prev) => !prev);
                        }}
                        title="Send table reaction"
                        aria-label="Send table reaction"
                        aria-expanded={reactionMenuOpen}
                      >
                        <WinterSnowCap variant="icon" />
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="9.5" />
                          <path d="M8.5 14.5c1 1.4 2.2 2 3.5 2s2.5-.6 3.5-2" />
                          <circle cx="9" cy="9.5" r="1" fill="currentColor" stroke="none" />
                          <circle cx="15" cy="9.5" r="1" fill="currentColor" stroke="none" />
                        </svg>
                      </button>
                      {reactionMenuOpen && (
                        <div className="match-reaction-popover" role="menu" aria-label="Table reactions">
                          {TABLE_REACTION_PRESETS.map((rx) => (
                            <button
                              key={rx.id}
                              type="button"
                              role="menuitem"
                              className="match-reaction-option"
                              onClick={() => sendReaction(rx.id)}
                            >
                              <span>{rx.emoji}</span>
                              <span>{rx.label}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <TurnIndicatorBar
                    playerName={activePlayer?.name || 'Player'}
                    seat={snapshot.currentPlayer}
                    isMyTurn={isMyTurn}
                    timeLeft={turnTimeLeft}
                    maxTime={turnSeconds}
                    diceValue={snapshot.dice}
                    hasLegalMoves={legal.length > 0}
                    phase={turnPhase}
                    reducedMotion={reducedMotion}
                    noticeMessage={
                      isMyTurn && actionSeat !== localSeat && actionSeat >= 0
                        ? "Partner Assist — tap your teammate's glowing pawn!"
                        : turnNoticeMessage
                    }
                  />

                  <div className="dice-tray-card match-right-dice-card">
                    <DiceRoller
                      value={displayDiceValue}
                      activeDice={snapshot.dice}
                      rolling={rolling}
                      canRoll={isMyTurn && snapshot.dice === null}
                      isMyTurn={isMyTurn}
                      onRoll={handleRollDice}
                      playerColor={activePlayer?.color}
                      playerName={activePlayer?.name}
                      timeLeft={turnTimeLeft}
                      maxTime={turnSeconds}
                      reducedMotion={reducedMotion}
                      streakCue={streakCue}
                    />
                  </div>

                  <div className="match-right-secondary-actions">
                    {localMatchState && localUndoStack.length > 0 && localSeat >= 0 && (
                      <button type="button" className="match-pill-action" onClick={undoLocalMove}>
                        <span>↩ Undo</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className={`match-pill-action ${captureHints ? 'is-active' : ''}`}
                      onClick={toggleCaptureHints}
                    >
                      <MatchBulbSvg />
                      <span>{captureHints ? 'Capture Hints: On' : 'Capture Hints'}</span>
                    </button>
                    <button
                      type="button"
                      className="match-pill-action btn-header-exit"
                      onClick={requestLeave}
                      aria-label="Exit Table"
                    >
                      <MatchExitDoorSvg />
                      <span>Exit Table</span>
                    </button>
                  </div>

                  {message && <p className="text-amber-300 text-xs text-center p-2">{message}</p>}
                </aside>
              )}
            </div>
          </div>

          <AppFooter />

          {elimination && (
            <EliminationOverlay
              key={elimination.id}
              event={elimination}
              reducedMotion={reducedMotion}
            />
          )}

          {renderModals()}
        </main>
      </GameBackground>
    );
  };

  return (
    <SeasonalThemeProvider
      edition={seasonalEdition}
      onChangeEdition={changeSeasonalEdition}
      reducedMotion={reducedMotion}
    >
      {renderCurrentView()}
    </SeasonalThemeProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <Theme theme={rollverseTableTheme} mode="dark">
    <App />
  </Theme>
);
