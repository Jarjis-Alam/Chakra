import React from 'react';
import { Dialog } from '@astryxdesign/core/Dialog';
import { EntryTitleCartouche, PalaceMenuBackdropSvg } from './EntryModalArtwork';
import { WinterModalFrostFrame } from './WinterPrimitives';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  ariaLabel?: string;
  maxWidth?: number;
  /** Hide default palace frame/header when the caller provides a custom framed layout. */
  hideHeader?: boolean;
  /** Stable hook for the dialog element itself (per-surface audits target it). */
  cardClassName?: string;
  children: React.ReactNode;
}

/**
 * App-wide dialog shell built on Astryx's Dialog: native modal semantics,
 * focus trapping, Escape/backdrop dismissal and focus return come from the
 * component system, wrapped in the Chakra Midnight Palace frame for every menu.
 */
export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  eyebrow,
  ariaLabel,
  maxWidth = 480,
  hideHeader = false,
  cardClassName,
  children,
}) => {
  const handleOpenChange = (open: boolean) => {
    if (!open) onClose();
  };

  const classes = ['modal-card'];
  if (!hideHeader) classes.push('palace-menu-modal-card');
  if (cardClassName) classes.push(cardClassName);

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
      width={maxWidth}
      padding={0}
      purpose="info"
      className={classes.join(' ')}
      aria-label={ariaLabel ?? title}
    >
      <WinterModalFrostFrame />
      {!hideHeader && (
        <>
          <PalaceMenuBackdropSvg />
          <header className="palace-menu-head">
            <button
              type="button"
              className="entry-palace-close-btn"
              onClick={onClose}
              aria-label="Close"
            >
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
            {eyebrow && <span className="entry-palace-eyebrow">{eyebrow}</span>}
            <EntryTitleCartouche title={title} />
          </header>
        </>
      )}

      <div className="modal-body">{children}</div>
    </Dialog>
  );
};
