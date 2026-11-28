import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface InfoHintProps {
  text: string;
  label?: string;
  className?: string;
}

export const InfoHint: React.FC<InfoHintProps> = ({
  text,
  label = 'Xem giải thích chỉ số',
  className = '',
}) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    placeBelow: boolean;
  }>({
    top: 0,
    left: 12,
    width: 288,
    placeBelow: false,
  });

  const updatePosition = useCallback(() => {
    const el = buttonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const viewportW = document.documentElement.clientWidth || window.innerWidth;
    const width = Math.min(288, viewportW - 24);
    const placeBelow = rect.top < 120;
    const rawLeft = rect.left + rect.width / 2 - width / 2;
    const left = Math.max(12, Math.min(rawLeft, viewportW - width - 12));
    setCoords({
      top: placeBelow ? rect.bottom + 8 : rect.top - 8,
      left,
      width,
      placeBelow,
    });
  }, []);

  const handleOpen = () => {
    updatePosition();
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !buttonRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleScrollOrResize = () => updatePosition();
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, updatePosition]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        onMouseEnter={handleOpen}
        onMouseLeave={() => setOpen(false)}
        onFocus={handleOpen}
        onBlur={() => setOpen(false)}
        onClick={(e) => {
          e.stopPropagation();
          if (open) {
            setOpen(false);
          } else {
            handleOpen();
          }
        }}
        className={`inline-flex items-center justify-center w-4 h-4 rounded-full border border-border-strong bg-surface text-text-muted hover:text-accent hover:border-accent focus-visible:outline-accent text-[10px] font-bold leading-none shrink-0 transition-colors cursor-help ${className}`.trim()}
      >
        !
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              transform: coords.placeBelow ? undefined : 'translateY(-100%)',
            }}
            className="z-[90] pointer-events-none"
          >
            <div className="animate-popover-in rounded-[var(--radius-control)] bg-sidebar-bg text-white px-3 py-2 text-xs leading-relaxed font-normal shadow-[var(--shadow-modal)] border border-[var(--sidebar-border)]">
              {text}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
