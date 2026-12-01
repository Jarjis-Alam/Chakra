import React, { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Switch } from '@astryxdesign/core/Switch';
import { Modal } from './Modal';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  sfxVolume: number;
  onVolumeChange: (volume: number) => void;
  captureHints: boolean;
  onToggleCaptureHints: () => void;
  hapticEnabled: boolean;
  onToggleHaptic: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  inRoom?: boolean;
  onLeaveMatch: () => void;
  triggerHaptic?: (type?: 'light' | 'medium' | 'success') => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  soundEnabled,
  onToggleSound,
  sfxVolume,
  onVolumeChange,
  captureHints,
  onToggleCaptureHints,
  hapticEnabled,
  onToggleHaptic,
  reducedMotion,
  onToggleReducedMotion,
  inRoom = true,
  onLeaveMatch,
  triggerHaptic,
}) => {
  const [confirmLeave, setConfirmLeave] = useState(false);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      eyebrow="PREFERENCES"
      title="Table Settings"
      ariaLabel="Game Settings"
      maxWidth={460}
      cardClassName="settings-modal-card"
    >
      <div className="settings-modal-body">
        {/* Setting 1: Sound Effects */}
        <div className="setting-row setting-row-switch">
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

        {/* Setting 2: SFX Volume */}
        <div className="setting-row setting-row-stacked">
          <div className="setting-info">
            <span className="setting-label">Sound volume</span>
            <span className="setting-desc">Room volume for the board sounds</span>
          </div>
          <div className="setting-slider-row">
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
            />
            <span className="volume-value">{Math.round(sfxVolume * 100)}%</span>
          </div>
        </div>

        {/* Setting 3: Capture threat hints */}
        <div className="setting-row setting-row-switch">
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

        {/* Setting 4: Haptic Feedback */}
        <div className="setting-row setting-row-switch">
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

        {/* Setting 5: Reduced Motion */}
        <div className="setting-row setting-row-switch">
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

        {/* Setting 6: Leave Match Table (only shown while inside a room) */}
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
