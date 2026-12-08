'use client';

import { useEffect, useState } from 'react';
import { animate } from 'framer-motion';

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  formatLocale?: boolean;
}

export function AnimatedCounter({
  value,
  duration = 1.1,
  prefix = '',
  suffix = '',
  decimals = 0,
  formatLocale = true,
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplayValue(latest),
    });
    return () => controls.stop();
  }, [value, duration]);

  const rounded = decimals > 0 ? Number(displayValue.toFixed(decimals)) : Math.round(displayValue);
  const formatted = formatLocale
    ? rounded.toLocaleString('es-CO', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : String(rounded);

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
