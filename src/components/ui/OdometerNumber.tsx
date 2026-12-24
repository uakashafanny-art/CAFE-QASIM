import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../lib/motion';

interface OdometerNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  format?: (val: number) => string;
  className?: string;
}

function defaultFormat(val: number): string {
  const n = Number.isFinite(val) ? Math.round(val) : 0;
  return n.toLocaleString('en-PK');
}

function buildDigitFrames(fromChar: string, toChar: string): string[] {
  const from = Number(fromChar);
  const to = Number(toChar);
  if (!Number.isInteger(from) || !Number.isInteger(to) || from === to) {
    return [toChar];
  }
  const frames: string[] = [String(from)];
  const stepCount = 3;
  const diff = (to - from + 10) % 10;
  if (diff <= stepCount) {
    for (let i = 1; i <= diff; i++) {
      frames.push(String((from + i) % 10));
    }
  } else {
    frames.push(String((from + 3) % 10));
    frames.push(String((from + 6) % 10));
    frames.push(String(to));
  }
  return frames;
}

export function OdometerNumber({
  value,
  prefix = '',
  suffix = '',
  format = defaultFormat,
  className = '',
}: OdometerNumberProps) {
  const formatted = format(value);
  const prevFormattedRef = useRef<string>(formatted);
  const prevValRef = useRef<number>(value);
  const [animKey, setAnimKey] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [fromFormatted, setFromFormatted] = useState(formatted);

  useEffect(() => {
    if (prevValRef.current === value && prevFormattedRef.current === formatted) {
      return;
    }
    const prevStr = prevFormattedRef.current;
    prevValRef.current = value;
    prevFormattedRef.current = formatted;

    if (prefersReducedMotion()) {
      setAnimating(false);
      return;
    }

    setFromFormatted(prevStr);
    setAnimating(true);
    setAnimKey((k) => k + 1);

    const timer = window.setTimeout(() => {
      setAnimating(false);
    }, 360);

    return () => window.clearTimeout(timer);
  }, [value, formatted]);

  if (!animating) {
    return (
      <span className={`tabular-nums inline-block ${className}`}>
        {prefix}
        {formatted}
        {suffix}
      </span>
    );
  }

  const targetChars = formatted.split('');
  const padLen = Math.max(0, targetChars.length - fromFormatted.length);
  const paddedFrom = '0'.repeat(padLen) + fromFormatted;
  const fromChars = paddedFrom.slice(-targetChars.length).split('');

  return (
    <span className={`tabular-nums inline-flex items-baseline ${className}`}>
      <span className="sr-only">
        {prefix}
        {formatted}
        {suffix}
      </span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {prefix && <span>{prefix}</span>}
        {targetChars.map((ch, idx) => {
          const isDigit = ch >= '0' && ch <= '9';
          if (!isDigit) {
            return <span key={`sep-${idx}`}>{ch}</span>;
          }
          const prevCh = fromChars[idx] && fromChars[idx] >= '0' && fromChars[idx] <= '9' ? fromChars[idx] : '0';
          const frames = buildDigitFrames(prevCh, ch);
          if (frames.length <= 1) {
            return <span key={`d-${idx}`}>{ch}</span>;
          }
          const shiftPct = ((frames.length - 1) / frames.length) * 100;
          return (
            <span
              key={`roll-${animKey}-${idx}`}
              className="inline-block overflow-hidden h-[1.15em] leading-[1.15em] align-bottom"
            >
              <span
                className="cq-odometer-track flex flex-col"
                style={
                  {
                    '--cq-odo-end': `-${shiftPct}%`,
                  } as React.CSSProperties
                }
              >
                {frames.map((f, fIdx) => (
                  <span key={fIdx} className="h-[1.15em] leading-[1.15em] block text-center">
                    {f}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
        {suffix && <span>{suffix}</span>}
      </span>
    </span>
  );
}
