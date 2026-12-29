import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Button } from '@astryxdesign/core/Button';
import { Modal } from './Modal';
import { copyTextSafe } from './clipboard';
import { buildCanonicalRoomUrl, buildRoomShareMessage, normalizeRoomCode } from './roomShare';
import { EntryKeyIconSvg, PalaceMedallionBadge } from './EntryModalArtwork';
import { D3CrossfadeText } from './motion/D3Crossfade';
import { useD3Impulse } from './motion/useD3Motion';

interface ShareModalProps {
  roomCode: string;
  isOpen: boolean;
  onClose: () => void;
  triggerHaptic?: (type?: 'light' | 'medium' | 'success') => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  roomCode,
  isOpen,
  onClose,
  triggerHaptic,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const [qrSvg, setQrSvg] = useState<string>('');
  const [shareError, setShareError] = useState<string>('');
  const copyCodeWrapRef = useRef<HTMLSpanElement | null>(null);
  const copyInviteWrapRef = useRef<HTMLSpanElement | null>(null);
  const qrWrapRef = useRef<HTMLDivElement | null>(null);

  useD3Impulse(copyCodeWrapRef, copiedCode, { peakScale: 1.08, preset: 'pop' });
  useD3Impulse(copyInviteWrapRef, copiedInvite, { peakScale: 1.04, preset: 'pop' });
  useD3Impulse(qrWrapRef, isOpen && Boolean(qrSvg), { peakScale: 1.035, preset: 'pop' });

  const normalizedCode = normalizeRoomCode(roomCode);
  const inviteUrl = buildCanonicalRoomUrl(normalizedCode);
  const shareMessage = buildRoomShareMessage(normalizedCode, inviteUrl);

  useEffect(() => {
    if (!isOpen) return;

    // Generate crisp QR code SVG pointing to the canonical /room/:roomCode URL
    QRCode.toString(inviteUrl, {
      type: 'svg',
      margin: 1,
      color: {
        dark: '#0c1b38',
        light: '#ffffff',
      },
    })
      .then((svg) => setQrSvg(svg))
      .catch((err) => console.error('Failed to generate QR code', err));
  }, [isOpen, inviteUrl]);

  const handleCopyCode = async () => {
    const ok = await copyTextSafe(normalizedCode);
    if (ok) {
      setShareError('');
      setCopiedCode(true);
      triggerHaptic?.('light');
      setTimeout(() => setCopiedCode(false), 2200);
    } else {
      setShareError('Failed to copy room code');
    }
  };

  const handleCopyInvite = async (noteOverride?: string) => {
    const ok = await copyTextSafe(shareMessage);
    if (ok) {
      setShareError('');
      setCopiedInvite(true);
      setShareNote(noteOverride || 'Invite copied to clipboard — ready to paste.');
      triggerHaptic?.('light');
      setTimeout(() => {
        setCopiedInvite(false);
        setShareNote('');
      }, 2400);
    } else {
      setShareError('Failed to copy invite message');
    }
  };

  const handleNativeShare = async () => {
    const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
    if (!canShare) {
      await handleCopyInvite('Sharing menu unavailable — invite copied instead.');
      return;
    }
    try {
      triggerHaptic?.('medium');
      await navigator.share({
        title: "You're invited to play CHAKRA!",
        text: shareMessage,
      });
    } catch (err: unknown) {
      const errName = err && typeof err === 'object' && 'name' in err ? String((err as { name?: string }).name) : '';
      if (errName !== 'AbortError') {
        await handleCopyInvite('Invite copied — paste to share!');
      }
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Invite Players"
      ariaLabel="Invite Friends"
      maxWidth={460}
      cardClassName="share-modal-card"
    >
      <div className="share-modal-body">
        {/* 1. Large Room Code Pill + Canonical Link Readout */}
        <div className="share-code-box">
          <div className="share-code-display">
            <div className="palace-share-code-left">
              <PalaceMedallionBadge>
                <EntryKeyIconSvg />
              </PalaceMedallionBadge>
              <div className="palace-share-code-meta">
                <span className="share-label">Room Code</span>
                <span className="share-code-text">#{normalizedCode}</span>
              </div>
            </div>
            <span ref={copyCodeWrapRef} style={{ display: 'inline-flex' }}>
              <Button
                variant="secondary"
                size="sm"
                label={copiedCode ? 'Copied' : 'Copy Code'}
                onClick={() => void handleCopyCode()}
              >
                <D3CrossfadeText text={copiedCode ? 'Copied ✓' : 'Copy Code'} durationMs={180} />
              </Button>
            </span>
          </div>
          <div className="share-url-readout" title={inviteUrl}>
            {inviteUrl}
          </div>
        </div>

        {/* 2. QR Code Scannable Card */}
        <div className="share-qr-section">
          <span className="share-label">SCAN TO JOIN INSTANTLY</span>
          <div ref={qrWrapRef} className="share-qr-wrapper">
            {qrSvg ? (
              <div
                className="share-qr-svg-container"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
                aria-label={`QR Code to join room ${normalizedCode}`}
              />
            ) : (
              <div className="share-qr-placeholder">Generating QR…</div>
            )}
          </div>
          <p className="share-qr-hint">Point phone camera to open the room lobby</p>
        </div>

        {/* 3. Native Share & Formatted Copy Invite Actions */}
        <div className="share-link-group">
          <Button
            variant="primary"
            width="100%"
            label="Share"
            onClick={() => void handleNativeShare()}
          />
          <span ref={copyInviteWrapRef} style={{ display: 'flex', width: '100%' }}>
            <Button
              variant="secondary"
              width="100%"
              label={copiedInvite ? 'Invite Copied' : 'Copy Invite'}
              onClick={() => void handleCopyInvite()}
            >
              <D3CrossfadeText text={copiedInvite ? 'Invite Copied ✓' : 'Copy Invite'} durationMs={180} />
            </Button>
          </span>
        </div>

        {shareNote && <div className="share-status-note" role="status">{shareNote}</div>}
        {shareError && <div className="share-error-toast">{shareError}</div>}
      </div>
    </Modal>
  );
};
