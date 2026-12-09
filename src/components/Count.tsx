import { useLayoutEffect, useRef } from 'react';
import { easedBetween } from '../lib/easing';

interface CountProps {
  value: number;
  /** Turns the number, on its way or arrived, into the text shown. Must not change between renders. */
  format(value: number): string;
  /** Follow the value at once: for a number the hand is driving. */
  snap?: boolean;
  /** How long a change takes to run, milliseconds. */
  ms?: number;
}

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A number that runs to its new value instead of jumping there, so the eye
 * can tell which way it went. The text is written straight to the page, a
 * frame at a time, without asking React to render each step.
 */
export function Count({ value, format, snap = false, ms = 420 }: CountProps) {
  const node = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);

  useLayoutEffect(() => {
    const element = node.current;
    if (!element) return;

    const paint = (next: number) => {
      shown.current = next;
      element.textContent = format(next);
    };

    const from = shown.current;
    if (snap || from === value || prefersStill()) {
      paint(value);
      return;
    }

    const started = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const progress = (now - started) / ms;
      paint(easedBetween(from, value, progress));
      if (progress < 1) frame = requestAnimationFrame(tick);
    });
    // A new value mid-run carries on from wherever the count had reached.
    return () => cancelAnimationFrame(frame);
  }, [value, format, snap, ms]);

  return <span ref={node} />;
}
