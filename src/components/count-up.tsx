'use client';

import { useEffect, useRef, useState } from 'react';

type Format = 'int' | 'money' | 'percent' | 'days';

interface Props {
  value: number;
  format?: Format;
  duration?: number;
  className?: string;
}

/** Animates a number on mount; formatting happens client-side so the prop stays serialisable. */
export function CountUp({ value, format = 'int', duration = 900, className }: Props) {
  const [display, setDisplay] = useState(0);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [value, duration]);

  const rendered =
    format === 'money'
      ? new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(
          Math.round(display)
        )
      : format === 'percent'
        ? `${Math.round(display)}%`
        : format === 'days'
          ? `${Math.round(display)} дн`
          : String(Math.round(display));

  return <span className={className}>{rendered}</span>;
}
