"use client";

import { useEffect, useId } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_PREMIUM } from "./MotionPrimitives";

/**
 * Full-screen 3D intro featuring ONLY the large, razor-sharp AlphaSage "A" mark
 * (no outer box, no blur, no halo) — the emerald arrow draws across the peak
 * and shoots upward before revealing the live site.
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
          exit={{ opacity: 0 }}
          transition={{ duration: 0.42, ease: EASE_PREMIUM }}
          onClick={onDone}
          role="status"
          aria-live="polite"
          aria-label="Loading AlphaSage"
        >
          <div className="as-splash-stage">
            <motion.div
              className="as-splash-mark"
              initial={{
                opacity: 0,
                scale: 0.72,
                rotateX: 18,
                rotateY: -22,
              }}
              animate={{
                opacity: 1,
                scale: [0.72, 1.03, 1],
                rotateX: [18, -3, 0],
                rotateY: [-22, 4, 0],
              }}
              exit={{
                opacity: 0,
                scale: 1.12,
              }}
              transition={{ duration: 0.85, ease: EASE_PREMIUM }}
            >
              <svg
                className="as-splash-svg"
                viewBox="10 6 44 46"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                overflow="visible"
                shapeRendering="geometricPrecision"
              >
                <defs>
                  <linearGradient id={peakId} x1="16" y1="48" x2="46" y2="14" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#58b9ff" />
                    <stop offset="55%" stopColor="#8b7bff" />
                    <stop offset="100%" stopColor="#e8f3ff" />
                  </linearGradient>
                  <linearGradient id={sigId} x1="14" y1="44" x2="50" y2="20" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#58b9ff" />
                    <stop offset="55%" stopColor="#7c6bff" />
                    <stop offset="100%" stopColor="#36e59c" />
                  </linearGradient>
                </defs>

                {/* Pure ascending "A" peak (no box, no border, no blur) */}
                <motion.path
                  d="M17.5 47L29.6 18.2C30.5 16 33.5 16 34.4 18.2L46.5 47"
                  stroke={`url(#${peakId})`}
                  strokeWidth="5.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0.35 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.62, ease: EASE_PREMIUM }}
                />

                {/* Apex dot */}
                <motion.circle
                  cx="32"
                  cy="12"
                  r="2.75"
                  fill="#58b9ff"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: [0, 1.35, 1], opacity: 1 }}
                  transition={{ delay: 0.45, duration: 0.36, ease: EASE_PREMIUM }}
                />

                {/* Rising center arrow: draws sharply across "A", then shoots upward out */}
                <motion.g
                  className="as-splash-arrow"
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{
                    x: [0, 0, 14],
                    y: [0, 0, -34],
                    scale: [1, 1.02, 1.2],
                    opacity: [1, 1, 0],
                  }}
                  transition={{
                    delay: 0.88,
                    duration: 0.86,
                    times: [0, 0.16, 1],
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <motion.path
                    d="M15.5 39.5L26 32.5L32.8 36.2L47.8 22.8"
                    stroke={`url(#${sigId})`}
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: 0.32, duration: 0.54, ease: EASE_PREMIUM }}
                  />
                  <motion.path
                    d="M41.6 22.5H48.2V29.1"
                    stroke="#36e59c"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ delay: 0.66, duration: 0.24, ease: EASE_PREMIUM }}
                  />
                </motion.g>
              </svg>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
