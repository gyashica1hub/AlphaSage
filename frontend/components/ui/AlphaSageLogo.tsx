"use client";

import { useId } from "react";

/**
 * Custom geometric AlphaSage brand mark:
 * An ascending "A" peak fused with a rising market-signal vector and AI apex node.
 */
export function AlphaSageLogo({ size = 36, className = "" }: { size?: number; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `as-bg-${uid}`;
  const rimId = `as-rim-${uid}`;
  const peakId = `as-peak-${uid}`;
  const signalId = `as-sig-${uid}`;
  const glowId = `as-glow-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="AlphaSage logo"
      role="img"
    >
      <defs>
        <linearGradient id={bgId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0d172a" />
          <stop offset="55%" stopColor="#070d18" />
          <stop offset="100%" stopColor="#0d1328" />
        </linearGradient>
        <linearGradient id={rimId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#58b9ff" />
          <stop offset="52%" stopColor="#7c6bff" />
          <stop offset="100%" stopColor="#36e59c" />
        </linearGradient>
        <linearGradient id={peakId} x1="16" y1="48" x2="46" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#58b9ff" />
          <stop offset="55%" stopColor="#8b7bff" />
          <stop offset="100%" stopColor="#e8f3ff" />
        </linearGradient>
        <linearGradient id={signalId} x1="14" y1="44" x2="50" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#58b9ff" />
          <stop offset="55%" stopColor="#7c6bff" />
          <stop offset="100%" stopColor="#36e59c" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="28%" r="55%">
          <stop offset="0%" stopColor="#58b9ff" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#04070d" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${glowId})`} />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="15.25" stroke={`url(#${rimId})`} strokeOpacity="0.92" strokeWidth="1.6" />

      <path
        d="M17.5 47L29.6 18.2C30.5 16 33.5 16 34.4 18.2L46.5 47"
        stroke={`url(#${peakId})`}
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 39.5L26 32.5L32.8 36.2L47.8 22.8"
        stroke={`url(#${signalId})`}
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M41.6 22.5H48.2V29.1"
        stroke="#36e59c"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="12" r="2.6" fill="#58b9ff" />
    </svg>
  );
}
