import React, { useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Switch } from '@astryxdesign/core/Switch';
import { Modal } from './Modal';
import { D3RubberGroup } from './motion/D3RubberGroup';
import { D3OdometerNumber } from './motion/D3Odometer';
import { useD3Impulse } from './motion/useD3Motion';
import {
  BOARD_THEME_OPTIONS,
  PAWN_SKIN_OPTIONS,
  resolveBoardTheme,
  resolvePawnSkin,
  type BoardThemeId,
  type PawnSkinId,
} from './board/palette';
import {
  PalaceHapticIcon,
  PalaceMedallionBadge,
  PalaceMusicIcon,
  PalacePawnIcon,
  PalaceSparklesIcon,
  PalaceSpeakerIcon,
  PalaceVolumeIcon,
} from './EntryModalArtwork';
import { VictoryMughalPawnSvg } from './VictoryArtwork';
import { SEASONAL_EDITION_OPTIONS, useSeasonalTheme } from './seasonalTheme';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  musicEnabled?: boolean;
  onToggleMusic?: () => void;
  winterChimesEnabled?: boolean;
  onToggleWinterChimes?: () => void;
  sfxVolume: number;
  onVolumeChange: (volume: number) => void;
  captureHints: boolean;
  onToggleCaptureHints: () => void;
  hapticEnabled: boolean;
  onToggleHaptic: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  boardTheme?: BoardThemeId;
  onChangeBoardTheme?: (theme: BoardThemeId) => void;
  pawnSkin?: PawnSkinId;
  onChangePawnSkin?: (skin: PawnSkinId) => void;
  boardTilt3D?: boolean;
  onToggleBoardTilt3D?: () => void;
  inRoom?: boolean;
  activeRulePills?: string[];
  turnSeconds?: number;
  onLeaveMatch: () => void;
  triggerHaptic?: (type?: 'light' | 'medium' | 'success') => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  soundEnabled,
  onToggleSound,
  musicEnabled = true,
  onToggleMusic,
  winterChimesEnabled = true,
  onToggleWinterChimes,
  sfxVolume,
  onVolumeChange,
  captureHints,
  onToggleCaptureHints,
  hapticEnabled,
  onToggleHaptic,
  reducedMotion,
  onToggleReducedMotion,
  boardTheme = 'ivory',
  onChangeBoardTheme,
  pawnSkin = 'lacquer',
  onChangePawnSkin,
  boardTilt3D = false,
  onToggleBoardTilt3D,
  inRoom = true,
  activeRulePills = [],
  turnSeconds = 30,
  onLeaveMatch,
  triggerHaptic,
}) => {
  const [confirmLeave, setConfirmLeave] = useState(false);
  const { edition, isWinter, setEdition } = useSeasonalTheme();
  const vaultPreviewRef = useRef<HTMLDivElement | null>(null);
  const vaultTrigger = `${edition}:${boardTheme}:${pawnSkin}`;
  useD3Impulse(vaultPreviewRef, vaultTrigger.length + (boardTheme === 'ivory' ? 1 : boardTheme.length) + (pawnSkin === 'lacquer' ? 1 : pawnSkin.length) + (isWinter ? 10 : 0), {
    peakScale: 1.028,
    preset: 'pop',
    reducedMotion,
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Table Settings"
      ariaLabel="Game Settings"
      maxWidth={500}
      cardClassName="settings-modal-card"
    >
      <div className="settings-modal-body">
        {/* Setting 1: Seasonal Theme Edition (Classic vs Winter) */}
        <div className="setting-row setting-row-stacked palace-cosmetic-row winter-edition-selector-row">
          <div className="palace-cosmetic-group">
            <div className="palace-edition-head-row">
              <span className="setting-label">Seasonal Theme Edition</span>
              <span className="palace-edition-badge">{isWinter ? 'Winter Active' : 'Classic Active'}</span>
            </div>
            <D3RubberGroup
              activeKey={edition}
              className="palace-cosmetic-swatches"
              pillClassName="is-vault-swatch"
              reducedMotion={reducedMotion}
              role="radiogroup"
              aria-label="Seasonal theme edition"
            >
              {SEASONAL_EDITION_OPTIONS.map((opt) => {
                const active = edition === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`palace-swatch-btn ${active ? 'is-active' : ''}`}
                    onClick={() => {
                      triggerHaptic?.('light');
                      setEdition(opt.id);
                    }}
                  >
                    <i className="palace-swatch-dot" style={{ background: opt.swatch }} aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </D3RubberGroup>
          </div>
        </div>

        {/* Setting 2: Sound Effects */}
        <div className="setting-row setting-row-switch">
          <div className="palace-setting-flex">
            <PalaceMedallionBadge>
              <PalaceSpeakerIcon />
            </PalaceMedallionBadge>
            <div className="palace-setting-control">
              <Switch
                label="Sound effects"
                description="Tactile audio for rolls, hops and captures"
                labelPosition="start"
                labelSpacing="spread"
                width="100%"
                value={soundEnabled}
                onChange={() => {
                  triggerHaptic?.('light');
                  onToggleSound();
                }}
              />
            </div>
          </div>
        </div>

        {/* Setting 2: Background Music */}
        {onToggleMusic && (
          <div className="setting-row setting-row-switch">
            <div className="palace-setting-flex">
              <PalaceMedallionBadge>
                <PalaceMusicIcon />
              </PalaceMedallionBadge>
              <div className="palace-setting-control">
                <Switch
                  label="Background music"
                  description="Soft ambient soundtrack during menus and matches"
                  labelPosition="start"
                  labelSpacing="spread"
                  width="100%"
                  value={musicEnabled && soundEnabled}
                  isDisabled={!soundEnabled}
                  onChange={() => {
                    triggerHaptic?.('light');
                    onToggleMusic();
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Setting 3: Audio Volume */}
        <div className="setting-row setting-row-stacked palace-volume-row">
          <div className="palace-volume-header">
            <PalaceMedallionBadge>
              <PalaceVolumeIcon />
            </PalaceMedallionBadge>
            <div className="setting-info">
              <span className="setting-label">Sound volume</span>
              <span className="setting-desc">Room volume for board effects and music</span>
            </div>
          </div>
          <div className="palace-volume-slider-row">
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(sfxVolume * 100)}
              onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
              disabled={!soundEnabled}
              aria-label="Sound effect volume"
              className="volume-slider"
              style={{ '--vol-pct': `${Math.round(sfxVolume * 100)}%` } as React.CSSProperties}
            />
            <span className="palace-pct-pill">
              <D3OdometerNumber value={Math.round(sfxVolume * 100)} suffix="%" durationMs={260} reducedMotion={reducedMotion} />
            </span>
          </div>
        </div>

        {/* Setting 3b: Optional Winter Chime SFX */}
        {isWinter && onToggleWinterChimes && (
          <div className="setting-row setting-row-switch">
            <div className="palace-setting-flex">
              <PalaceMedallionBadge>
                <PalaceSparklesIcon />
              </PalaceMedallionBadge>
              <div className="palace-setting-control">
                <Switch
                  label="Winter chime SFX"
                  description="Crystal bell shimmer on rolls, hops, and captures"
                  labelPosition="start"
                  labelSpacing="spread"
                  width="100%"
                  value={winterChimesEnabled && soundEnabled}
                  isDisabled={!soundEnabled}
                  onChange={() => {
                    triggerHaptic?.('light');
                    onToggleWinterChimes();
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Setting 4: Capture threat hints */}
        <div className="setting-row setting-row-switch">
          <div className="palace-setting-flex">
            <PalaceMedallionBadge>
              <PalacePawnIcon />
            </PalaceMedallionBadge>
            <div className="palace-setting-control">
              <Switch
                label="Capture threat hints"
                description="Mark your pawns an opponent could capture next roll"
                labelPosition="start"
                labelSpacing="spread"
                width="100%"
                value={captureHints}
                onChange={() => {
                  triggerHaptic?.('light');
                  onToggleCaptureHints();
                }}
              />
            </div>
          </div>
        </div>

        {/* Setting 5: Haptic Feedback */}
        <div className="setting-row setting-row-switch">
          <div className="palace-setting-flex">
            <PalaceMedallionBadge>
              <PalaceHapticIcon />
            </PalaceMedallionBadge>
            <div className="palace-setting-control">
              <Switch
                label="Haptic feedback"
                description="Vibrations on turns, rolls and legal pawn moves"
                labelPosition="start"
                labelSpacing="spread"
                width="100%"
                value={hapticEnabled}
                onChange={() => {
                  triggerHaptic?.('light');
                  onToggleHaptic();
                }}
              />
            </div>
          </div>
        </div>

        {/* Setting 6: Reduced Motion */}
        <div className="setting-row setting-row-switch">
          <div className="palace-setting-flex">
            <PalaceMedallionBadge>
              <PalaceSparklesIcon />
            </PalaceMedallionBadge>
            <div className="palace-setting-control">
              <Switch
                label="Reduced motion"
                description="Skip hopping animations for faster, instant token placement"
                labelPosition="start"
                labelSpacing="spread"
                width="100%"
                value={reducedMotion}
                onChange={() => {
                  triggerHaptic?.('light');
                  onToggleReducedMotion();
                }}
              />
            </div>
          </div>
        </div>

        {/* Setting 6b: 3D Table Perspective */}
        {onToggleBoardTilt3D && (
          <div className="setting-row setting-row-switch">
            <div className="palace-setting-flex">
              <PalaceMedallionBadge>
                <PalacePawnIcon />
              </PalaceMedallionBadge>
              <div className="palace-setting-control">
                <Switch
                  label="3D table view"
                  description="Tilt the board into a sculpted 2.5D tabletop angle"
                  labelPosition="start"
                  labelSpacing="spread"
                  width="100%"
                  value={boardTilt3D}
                  onChange={() => {
                    triggerHaptic?.('light');
                    onToggleBoardTilt3D();
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Setting 8: Palace Vault — Live Preview + Board Material & Pawn Finish */}
        {(onChangeBoardTheme || onChangePawnSkin) && (() => {
          const activeTheme = resolveBoardTheme(boardTheme);
          const activeSkinId = resolvePawnSkin(pawnSkin);
          const activeSkinOpt = PAWN_SKIN_OPTIONS.find((s) => s.id === activeSkinId) || PAWN_SKIN_OPTIONS[0];
          return (
            <div className="setting-row setting-row-stacked palace-cosmetic-row">
              <div
                ref={vaultPreviewRef}
                className={`palace-live-preview ${isWinter ? 'is-winter-vault' : ''}`}
                data-board-theme={activeTheme.id}
                data-pawn-skin={activeSkinId}
                aria-label={`Live preview: ${activeTheme.label} with ${activeSkinOpt.label} pawns`}
              >
                <div className="palace-preview-tiles is-quad" aria-hidden="true">
                  <span
                    className="palace-preview-cell"
                    style={{
                      background: 'linear-gradient(135deg, #f05a46 0%, #bd2318 100%)',
                      borderColor: activeTheme.seam,
                    }}
                  />
                  <span
                    className="palace-preview-cell is-star"
                    style={{
                      background: activeTheme.safeCore,
                      borderColor: isWinter ? '#9ad0f8' : activeTheme.seam,
                      color: activeTheme.safeStar,
                    }}
                  >
                    ★
                  </span>
                  <span
                    className="palace-preview-cell"
                    style={{ background: activeTheme.ivoryTop, borderColor: activeTheme.seam }}
                  />
                  <span
                    className="palace-preview-cell"
                    style={{ background: activeTheme.ivory, borderColor: activeTheme.seam }}
                  />
                </div>
                <div className="palace-preview-meta">
                  <span className="palace-preview-kicker">
                    {isWinter ? 'Winter Vault Preview' : 'Live Vault Preview'}
                  </span>
                  <strong>{activeTheme.label} · {activeSkinOpt.label}</strong>
                </div>
                <div className="palace-preview-pawns-pair" aria-hidden="true">
                  <div className={`palace-preview-pawn skin-${activeSkinId}`}>
                    <VictoryMughalPawnSvg color="red" crowned uid="settings-vault-red" />
                  </div>
                  <div className={`palace-preview-pawn is-secondary skin-${activeSkinId}`}>
                    <VictoryMughalPawnSvg color="blue" uid="settings-vault-blue" />
                  </div>
                </div>
              </div>
              {onChangeBoardTheme && (
              <div className="palace-cosmetic-group">
                <span className="setting-label">Board Material</span>
                <D3RubberGroup
                  activeKey={resolveBoardTheme(boardTheme).id}
                  className="palace-cosmetic-swatches"
                  pillClassName="is-vault-swatch"
                  reducedMotion={reducedMotion}
                  role="radiogroup"
                  aria-label="Board theme"
                >
                  {BOARD_THEME_OPTIONS.map((opt) => {
                    const active = resolveBoardTheme(boardTheme).id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`palace-swatch-btn ${active ? 'is-active' : ''}`}
                        onClick={() => {
                          triggerHaptic?.('light');
                          onChangeBoardTheme(opt.id);
                        }}
                      >
                        <i className="palace-swatch-dot" style={{ background: opt.swatch }} aria-hidden="true" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </D3RubberGroup>
              </div>
            )}
            {onChangePawnSkin && (
              <div className="palace-cosmetic-group">
                <span className="setting-label">Pawn Finish</span>
                <D3RubberGroup
                  activeKey={resolvePawnSkin(pawnSkin)}
                  className="palace-cosmetic-swatches"
                  pillClassName="is-vault-swatch"
                  reducedMotion={reducedMotion}
                  role="radiogroup"
                  aria-label="Pawn finish"
                >
                  {PAWN_SKIN_OPTIONS.map((opt) => {
                    const active = resolvePawnSkin(pawnSkin) === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`palace-swatch-btn ${active ? 'is-active' : ''}`}
                        onClick={() => {
                          triggerHaptic?.('light');
                          onChangePawnSkin(opt.id);
                        }}
                      >
                        <i className="palace-swatch-dot" style={{ background: opt.swatch }} aria-hidden="true" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </D3RubberGroup>
              </div>
            )}
            </div>
          );
        })()}

        {/* Active Table Rules Summary (helpful on mobile where left rail is hidden) */}
        {inRoom && (
          <div className="setting-group settings-rules-group" aria-label="Active table rules">
            <div className="setting-label">Table Rules</div>
            <div className="settings-rules-chips">
              {activeRulePills.length > 0 ? (
                <>
                  {activeRulePills.map((pill) => (
                    <span key={pill} className="settings-rule-chip">
                      {pill}
                    </span>
                  ))}
                  {!activeRulePills.some((p) => p.endsWith('s Turn')) && (
                    <span className="settings-rule-chip">{turnSeconds}s Turn</span>
                  )}
                </>
              ) : (
                <span className="settings-rule-chip">Classic Rules · {turnSeconds}s Turn</span>
              )}
            </div>
          </div>
        )}

        {/* Setting 6: Desktop Keyboard Shortcuts */}
        <div className="setting-group settings-shortcuts-group" aria-label="Desktop keyboard shortcuts">
          <div className="setting-label">Keyboard Shortcuts (Desktop)</div>
          <div className="settings-shortcuts-list">
            <div className="settings-shortcut-row">
              <span>Roll dice</span>
              <span><kbd>Space</kbd> / <kbd>R</kbd></span>
            </div>
            <div className="settings-shortcut-row">
              <span>Move pawn (legal 1–4)</span>
              <span><kbd>1</kbd> – <kbd>4</kbd></span>
            </div>
            <div className="settings-shortcut-row">
              <span>Mute audio</span>
              <span><kbd>M</kbd></span>
            </div>
          </div>
        </div>

        {/* Setting 7: Leave Match Table (only shown while inside a room) */}
        {inRoom && (
          <div className="settings-danger-zone">
            {!confirmLeave ? (
              <Button
                className="btn-danger-outline"
                variant="destructive"
                label="Leave match table"
                onClick={() => {
                  triggerHaptic?.('medium');
                  setConfirmLeave(true);
                }}
              />
            ) : (
              <div className="leave-confirmation-card">
                <span className="leave-confirm-text">
                  Forfeit your seat and return to lobby?
                </span>
                <div className="leave-confirm-actions">
                  <Button
                    variant="secondary"
                    size="sm"
                    label="Cancel"
                    onClick={() => setConfirmLeave(false)}
                  />
                  <Button
                    variant="destructive"
                    size="sm"
                    label="Yes, leave"
                    onClick={() => {
                      triggerHaptic?.('success');
                      onLeaveMatch();
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
