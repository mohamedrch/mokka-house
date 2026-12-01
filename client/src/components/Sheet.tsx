import { useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useModal } from '../hooks';

interface Props {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
  /** "sheet": bottom sheet on mobile, centred dialog from md. "dialog": always centred. */
  variant?: 'sheet' | 'dialog';
  maxWidth?: string;
}

/** Accessible modal container (focus trap, Esc, scroll lock, restores focus). */
export function Sheet({ open, onClose, labelledBy, children, variant = 'sheet', maxWidth }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  useModal(open, onClose, panel);
  if (!open) return null;

  const isSheet = variant === 'sheet';
  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex justify-center ${isSheet ? 'items-end md:items-center md:p-6' : 'items-center p-4'}`}
    >
      <div className="absolute inset-0 animate-fade-in bg-espresso/55 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`relative flex w-full flex-col overflow-hidden bg-paper shadow-sheet outline-none animate-sheet-in ${
          isSheet ? `max-h-[92dvh] rounded-t-[28px] md:max-h-[88vh] md:rounded-[28px] ${maxWidth ?? 'md:max-w-xl'}` : `max-h-[90dvh] rounded-2xl ${maxWidth ?? 'max-w-lg'}`
        }`}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
