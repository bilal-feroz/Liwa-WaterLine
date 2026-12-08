import { useMemo } from 'react';
import { encode } from 'uqr';
import { qrPath } from './qrPath';

interface QrCodeProps {
  value: string;
  /** What the code is for, read out in place of the pattern. */
  label: string;
  className?: string;
}

/**
 * A QR code as inline SVG: black on white whatever the page colours are,
 * with the quiet margin scanners need.
 */
export function QrCode({ value, label, className }: QrCodeProps) {
  const { size, path } = useMemo(() => {
    const qr = encode(value, { ecc: 'M', border: 3 });
    return { size: qr.size, path: qrPath(qr.data) };
  }, [value]);

  return (
    <svg
      className={className}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <rect width={size} height={size} fill="#ffffff" />
      <path d={path} fill="#000000" />
    </svg>
  );
}
