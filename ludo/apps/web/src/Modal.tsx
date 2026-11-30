import React from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  ariaLabel?: string;
  maxWidth?: number;
  /** Stable hook for the dialog element itself (per-surface audits target it). */
  cardClassName?: string;
  children: React.ReactNode;
}

/**
 * App-wide dialog shell built on Astryx's Dialog: native modal semantics,
 * focus trapping, Escape/backdrop dismissal and focus return come from the
 * component system, while the header layout and body spacing stay the game's.
 */
export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  eyebrow,
  ariaLabel,
  maxWidth = 480,
  cardClassName,
  children,
}) => {
  const handleOpenChange = (open: boolean) => {
    if (!open) onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
      width={maxWidth}
      padding={0}
      purpose="info"
      className={cardClassName ? `modal-card ${cardClassName}` : 'modal-card'}
      aria-label={ariaLabel ?? title}
    >
      <DialogHeader
        title={
          <span className="modal-title-stack">
            {eyebrow && (
              <span className="modal-badge-eyebrow" aria-hidden="true">
                {eyebrow}
              </span>
            )}
            <span className="modal-title">{title}</span>
          </span>
        }
        onOpenChange={handleOpenChange}
      />

      <div className="modal-body">{children}</div>
    </Dialog>
  );
};
