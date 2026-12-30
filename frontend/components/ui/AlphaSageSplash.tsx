"use client";

import { useEffect, useId } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_PREMIUM } from "./MotionPrimitives";

/**
 * Crisp, luxury 3D intro splash showcasing the AlphaSage "A" mark in pure
 * vector precision (zero blur, zero bitmap upscaling).
 *
 * Choreography (~1.85s):
 *  1. The outer "A" peak sweeps in with a subtle 3D Y-tilt settling flat to 0°.
 *  2. The market-signal line traces cleanly *in place* along its exact path,
 *     locks the emerald arrowhead, and sends one crisp white-mint light pulse
 *     along the vector.
 *  3. The cyan apex dot lands with a single thin concentric ripple ring.
 *  4. The splash lifts & cross-fades cleanly into the live site.
 */
export function AlphaSageSplash({
  visible,
  onDone,
}: {
  visible: boolean;
  onDone: () => void;
}) {
  const uid = useId().replace(/:/g, "");
  const peakId = `sp-peak-${uid}`;
  const sigId = `sp-sig-${uid}`;
  const pulseId = `sp-pulse-${uid}`;

  useEffect(() => {
    if (!visible) return;
    const onKey = () => onDone();
    window.addEventListener("keydown", onKey, { once: true });
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, onDone]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="as-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.45, ease: EASE_PREMIUM }}
          onClick={onDone}
          role="status"
          aria-live="polite"
          aria-label="Loading AlphaSage"
        >
          <div className="as-splash-stage">
            <motion.div
              className="as-splash-mark"
              initial={{ opacity: 0, rotateY: -26, rotateX: 12, scale: 0.9 }}
              animate={{ opacity: 1, rotateY: 0, rotateX: 0, scale: 1 }}
              transition={{ duration: 0.78, ease: EASE_PREMIUM }}
            >
              <svg
                className="as-splash-svg"
                viewBox="0 0 64 64"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                shapeRendering="geometricPrecision"
              >
                <defs>
                  <linearGradient id={peakId} x1="16" y1="48" x2="46" y2="14" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#58b9ff" />
                    <stop offset="52%" stopColor="#8b7bff" />
                    <stop offset="100%" stopColor="#e8f3ff" />
                  </linearGradient>
                  <linearGradient id={sigId} x1="14" y1="42" x2="49" y2="22" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#58b9ff" />
                    <stop offset="52%" stopColor="#7c6bff" />
                    <stop offset="100%" stopColor="#36e59c" />
                  </linearGradient>
                  <linearGradient id={pulseId} x1="15" y1="40" x2="48" y2="22" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                    <stop offset="50%" stopColor="#eafff6" stopOpacity="1" />
                    <stop offset="100%" stopColor="#36e59c" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Thin crisp architectural compass ring drawing cleanly behind the peak */}
                <motion.circle
                  cx="32"
                  cy="31"
                  r="27"
                  stroke="rgba(88, 185, 255, 0.22)"
                  strokeWidth="0.65"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: [0, 0.9, 0.35] }}
                  transition={{ duration: 0.95, ease: EASE_PREMIUM }}
                />

                {/* Ascending "A" peak */}
                <motion.path
                  d="M17.5 47L29.6 18.2C30.5 16 33.5 16 34.4 18.2L46.5 47"
                  stroke={`url(#${peakId})`}
                  strokeWidth="5.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.68, ease: EASE_PREMIUM }}
                />

                {/* Crisp thin ripple radiating cleanly from the apex dot (no blur) */}
                <motion.circle
                  cx="32"
                  cy="12"
                  r="2.7"
                  stroke="#58b9ff"
                  strokeWidth="0.7"
                  fill="none"
                  initial={{ scale: 1, opacity: 0 }}
                  animate={{ scale: [1, 3.6], opacity: [0, 0.75, 0] }}
                  transition={{ delay: 0.56, duration: 0.85, ease: "easeOut" }}
                  style={{ transformOrigin: "32px 12px" }}
                />

                {/* Sharp cyan apex dot */}
                <motion.circle
                  cx="32"
                  cy="12"
                  r="2.65"
                  fill="#58b9ff"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.44, duration: 0.36, ease: EASE_PREMIUM }}
                  style={{ transformOrigin: "32px 12px" }}
                />

                {/* Razor-sharp signal arrow path — traces smoothly IN PLACE (no detach, no blur!) */}
                <motion.path
                  d="M15.5 39.5L26 32.5L32.8 36.2L47.8 22.8"
                  stroke={`url(#${sigId})`}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.34, duration: 0.62, ease: EASE_PREMIUM }}
                />

                {/* Crisp one-shot light shimmer running seamlessly along the signal path */}
                <motion.path
                  d="M15.5 39.5L26 32.5L32.8 36.2L47.8 22.8"
                  stroke={`url(#${pulseId})`}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0.24, pathOffset: -0.24, opacity: 0 }}
                  animate={{ pathLength: 0.28, pathOffset: 1.05, opacity: [0, 1, 0] }}
                  transition={{ delay: 0.92, duration: 0.68, ease: "easeInOut" }}
                />

                {/* Emerald arrowhead locks crisply onto the tip */}
                <motion.path
                  d="M41.6 22.5H48.2V29.1"
                  stroke="#36e59c"
                  strokeWidth="3.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ delay: 0.78, duration: 0.28, ease: EASE_PREMIUM }}
                />
              </svg>
            </motion.div>

            {/* Thin crisp animated progress hairline underneath */}
            <div className="as-splash-track" aria-hidden="true">
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.55, ease: EASE_PREMIUM }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
