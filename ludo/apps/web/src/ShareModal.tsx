import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Button } from '@astryxdesign/core/Button';
import { Modal } from './Modal';
import { EntryKeyIconSvg, PalaceMedallionBadge } from './EntryModalArtwork';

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
  const [copiedLink, setCopiedLink] = useState(false);
  const [qrSvg, setQrSvg] = useState<string>('');
  const [shareError, setShareError] = useState<string>('');

  const inviteUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/?room=${roomCode}`
    : `/?room=${roomCode}`;

  const hasNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!isOpen) return;

    // Generate crisp QR code SVG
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
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      triggerHaptic?.('light');
      setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      setShareError('Failed to copy to clipboard');
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      triggerHaptic?.('light');
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setShareError('Failed to copy to clipboard');
    }
  };

  const handleNativeShare = async () => {
    if (!hasNativeShare) return;
    try {
      triggerHaptic?.('medium');
      await navigator.share({
        title: 'Join My Royal Chakra Salon',
        text: `Play Chakra with me! Join Private Room #${roomCode}:`,
        url: inviteUrl,
      });
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        handleCopyLink();
      }
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      eyebrow="PRIVATE SALON"
      title="Invite Players"
      ariaLabel="Invite Friends"
      maxWidth={460}
      cardClassName="share-modal-card"
    >
      <div className="share-modal-body">
        {/* 1. Large Room Code Pill */}
        <div className="share-code-box">
          <div className="share-code-display">
            <div className="palace-share-code-left">
              <PalaceMedallionBadge>
                <EntryKeyIconSvg />
              </PalaceMedallionBadge>
              <div className="palace-share-code-meta">
                <span className="share-label">ROOM CODE</span>
                <span className="share-code-text">#{roomCode}</span>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              label={copiedCode ? 'Copied' : 'Copy code'}
              onClick={handleCopyCode}
            />
          </div>
        </div>

        {/* 2. QR Code Scannable Card */}
        <div className="share-qr-section">
          <span className="share-label">SCAN TO JOIN INSTANTLY</span>
          <div className="share-qr-wrapper">
            {qrSvg ? (
              <div
                className="share-qr-svg-container"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
                aria-label={`QR Code to join room ${roomCode}`}
              />
            ) : (
              <div className="share-qr-placeholder">Generating QR…</div>
            )}
          </div>
          <p className="share-qr-hint">Point phone camera to open salon automatically</p>
        </div>

        {/* 3. Direct Share Link & Native Share Button */}
        <div className="share-link-group">
          <Button
            variant="secondary"
            width="100%"
            label={copiedLink ? 'Link copied' : 'Copy invitation link'}
            onClick={handleCopyLink}
          />

          {hasNativeShare && (
            <Button
              variant="primary"
              width="100%"
              label="Share via apps"
              onClick={handleNativeShare}
            />
          )}
        </div>

        {shareError && <div className="share-error-toast">{shareError}</div>}
      </div>
    </Modal>
  );
};
