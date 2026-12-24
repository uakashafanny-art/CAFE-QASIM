import React, { useEffect, useRef, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { useMagneticButton } from '../../lib/motion';

interface ActionProgressButtonProps {
  onAction: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  idleContent: React.ReactNode;
  busyContent?: React.ReactNode;
  doneContent?: React.ReactNode;
  ariaLabel?: string;
  className?: string;
  magnetic?: boolean;
  squash?: boolean;
  testId?: string;
}

export function ActionProgressButton({
  onAction,
  disabled = false,
  idleContent,
  busyContent,
  doneContent,
  ariaLabel,
  className = '',
  magnetic = false,
  squash = true,
  testId,
}: ActionProgressButtonProps) {
  const [phase, setPhase] = useState<'idle' | 'busy' | 'done'>('idle');
  const timersRef = useRef<number[]>([]);
  const { ref, onPointerMove, onPointerLeave } = useMagneticButton<HTMLButtonElement>(4);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    clearTimers();
    setPhase('busy');
    onAction(e);

    const t1 = window.setTimeout(() => {
      setPhase('done');
    }, 150);
    const t2 = window.setTimeout(() => {
      setPhase('idle');
    }, 850);
    timersRef.current = [t1, t2];
  };

  return (
    <button
      ref={magnetic ? ref : undefined}
      type="button"
      disabled={disabled}
      onClick={handleClick}
      onPointerMove={magnetic ? onPointerMove : undefined}
      onPointerLeave={magnetic ? onPointerLeave : undefined}
      aria-label={ariaLabel}
      data-testid={testId}
      data-action-phase={phase}
      className={`${squash ? 'cq-btn-squash' : ''} ${
        magnetic ? 'transition-transform duration-200 ease-out' : ''
      } ${className}`}
    >
      {phase === 'busy' ? (
        busyContent ?? (
          <span className="inline-flex items-center justify-center gap-1.5">
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
            <span>Add...</span>
          </span>
        )
      ) : phase === 'done' ? (
        doneContent ?? (
          <span className="inline-flex items-center justify-center gap-1.5 cq-pop-in">
            <Check className="w-3.5 h-3.5 shrink-0 stroke-[3]" aria-hidden="true" />
            <span>Added</span>
          </span>
        )
      ) : (
        idleContent
      )}
    </button>
  );
}
