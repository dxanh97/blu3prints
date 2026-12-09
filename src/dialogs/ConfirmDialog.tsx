import { useEffect, useRef } from 'react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { Icon } from '../ui/Icon';

export interface DialogOptions {
  eyebrow: string;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  info?: boolean;
  onConfirm?: () => void;
}

interface ConfirmDialogProps extends DialogOptions {
  onClose: () => void;
}

export function ConfirmDialog({
  eyebrow,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  info = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const focusRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    focusRef.current?.focus();
  }, []);

  useEscapeKey(onClose);

  const confirm = () => {
    onConfirm?.();
    onClose();
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="dialog"
        role={danger ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-message"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dialog-body">
          <span className="eyebrow">{eyebrow}</span>
          <h2 id="dialog-title">{title}</h2>
          <p id="dialog-message">{message}</p>
        </div>
        <div className="dialog-actions">
          {info ? (
            <button className="btn" onClick={onClose} ref={focusRef}>
              OK
            </button>
          ) : (
            <>
              <button className="btn" onClick={onClose} ref={danger ? focusRef : null}>
                Cancel
              </button>
              <button
                className={`btn${danger ? ' btn-redline' : ''}`}
                onClick={confirm}
                ref={danger ? null : focusRef}
              >
                {danger && <Icon name="erase" />} {confirmLabel}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
