import { useCallback, useEffect, useRef } from 'react';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function supportsFinePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/**
 * Lightweight magnetic attraction for primary CTA buttons on fine-pointer desktop devices.
 * Animates GPU transform only; automatically disabled on touch and reduced-motion.
 */
export function useMagneticButton<T extends HTMLElement = HTMLElement>(maxShiftPx = 4) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    return () => {
      if (el) el.style.transform = '';
    };
  }, []);

  const onPointerMove = useCallback(
    (e: React.PointerEvent<T>) => {
      if (e.pointerType !== 'mouse' || prefersReducedMotion() || !supportsFinePointer()) return;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      const dx = Math.max(-maxShiftPx, Math.min(maxShiftPx, nx * maxShiftPx));
      const dy = Math.max(-maxShiftPx, Math.min(maxShiftPx, ny * maxShiftPx));
      el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
    },
    [maxShiftPx]
  );

  const onPointerLeave = useCallback(() => {
    const el = ref.current;
    if (el) el.style.transform = '';
  }, []);

  return { ref, onPointerMove, onPointerLeave };
}

/**
 * Subtle desktop pointer velocity/perspective tilt for menu & deal cards.
 * Uses GPU transform only and resets smoothly on leave.
 */
export function useCardTilt<T extends HTMLElement = HTMLElement>(maxDeg = 2.4) {
  const ref = useRef<T | null>(null);

  const onPointerMove = useCallback(
    (e: React.PointerEvent<T>) => {
      if (e.pointerType !== 'mouse' || prefersReducedMotion() || !supportsFinePointer()) return;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      const rotY = Math.max(-maxDeg, Math.min(maxDeg, px * maxDeg * 2));
      const rotX = Math.max(-maxDeg, Math.min(maxDeg, -py * maxDeg * 2));
      el.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(0, -2px, 0)`;
    },
    [maxDeg]
  );

  const onPointerLeave = useCallback(() => {
    const el = ref.current;
    if (el) el.style.transform = '';
  }, []);

  return { ref, onPointerMove, onPointerLeave };
}
