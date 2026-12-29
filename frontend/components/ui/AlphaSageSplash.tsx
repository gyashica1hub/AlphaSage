"use client";

import { useEffect, useId } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_PREMIUM } from "./MotionPrimitives";

/**
 * Full-screen 3D brand intro splash shown on initial page load.
 * The AlphaSage emblem rotates into center stage in 3D space, then the inner
 * emerald signal arrow draws and shoots upward out of the "A" before revealing
 * the live application underneath.
 */
export function AlphaSageSplash({
  visible,
  onDone,
}: {
  visible: boolean;
  onDone: () => void;
}) {
  const uid = useId().replace(/:/g, "");
  const bgId = `sp-bg-${uid}`;
  const rimId = `sp-rim-${uid}`;
  const peakId = `sp-peak-${uid}`;
  const sigId = `sp-sig-${uid}`;
  const glowId = `sp-glow-${uid}`;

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
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.48, ease: EASE_PREMIUM }}
          onClick={onDone}
          role="status"
          aria-live="polite"
          aria-label="Loading AlphaSage"
        >
          {/* Ambient radial aura matching AlphaSage palette */}
          <motion.div
            className="as-splash-aura"
            initial={{ opacity: 0, scale: 0.65 }}
            animate={{ opacity: [0, 0.9, 1], scale: [0.65, 1.08, 1.25] }}
            transition={{ duration: 1.75, ease: EASE_PREMIUM }}
          />
          <div className="as-splash-grid" />

          {/* 3D Perspective Stage */}
          <div className="as-splash-stage">
            <motion.div
              className="as-splash-card"
              initial={{
                opacity: 0,
                scale: 0.52,
                rotateX: 28,
                rotateY: -34,
                z: -140,
              }}
              animate={{
                opacity: 1,
                scale: [0.52, 1.04, 1],
                rotateX: [28, -4, 0],
                rotateY: [-34, 6, 0],
                z: [-140, 24, 0],
              }}
              exit={{
                opacity: 0,
                scale: 1.18,
                rotateX: -8,
                z: 90,
              }}
              transition={{ duration: 0.95, ease: EASE_PREMIUM }}
            >
              {/* Soft 3D rim reflection beneath the tile */}
              <motion.div
                className="as-splash-shadow"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: [0, 0.75, 0.55], scale: [0.6, 1.08, 1] }}
                transition={{ duration: 0.9, ease: EASE_PREMIUM }}
              />

              {/* Diagonal glass specular sweep clipped neatly inside the tile */}
              <div className="as-splash-shine-clip" aria-hidden="true">
                <motion.div
                  className="as-splash-shine"
                  initial={{ x: "-140%", opacity: 0 }}
                  animate={{ x: "180%", opacity: [0, 0.55, 0] }}
                  transition={{ delay: 0.45, duration: 0.85, ease: "easeInOut" }}
                />
              </div>

              <svg
                className="as-splash-svg"
                viewBox="0 0 64 64"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                overflow="visible"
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
                  <linearGradient id={sigId} x1="14" y1="44" x2="50" y2="20" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#58b9ff" />
                    <stop offset="55%" stopColor="#7c6bff" />
                    <stop offset="100%" stopColor="#36e59c" />
                  </linearGradient>
                  <radialGradient id={glowId} cx="50%" cy="28%" r="55%">
                    <stop offset="0%" stopColor="#58b9ff" stopOpacity="0.38" />
                    <stop offset="100%" stopColor="#04070d" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Base tile */}
                <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
                <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${glowId})`} />
                <motion.rect
                  x="2.75"
                  y="2.75"
                  width="58.5"
                  height="58.5"
                  rx="15.25"
                  stroke={`url(#${rimId})`}
                  strokeWidth="1.6"
                  initial={{ pathLength: 0, opacity: 0.3 }}
                  animate={{ pathLength: 1, opacity: 0.95 }}
                  transition={{ duration: 0.72, ease: EASE_PREMIUM }}
                />

                {/* Ascending "A" peak */}
                <motion.path
                  d="M17.5 47L29.6 18.2C30.5 16 33.5 16 34.4 18.2L46.5 47"
                  stroke={`url(#${peakId})`}
                  strokeWidth="5.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0.25 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ delay: 0.12, duration: 0.65, ease: EASE_PREMIUM }}
                />

                {/* Apex node */}
                <motion.circle
                  cx="32"
                  cy="12"
                  r="2.7"
                  fill="#58b9ff"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: [0, 1.45, 1], opacity: 1 }}
                  transition={{ delay: 0.55, duration: 0.42, ease: EASE_PREMIUM }}
                />

                {/* Rising center arrow group: draws across "A", then shoots upward out of the emblem! */}
                <motion.g
                  className="as-splash-arrow"
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{
                    x: [0, 0, 12],
                    y: [0, 0, -28],
                    scale: [1, 1.03, 1.24],
                    opacity: [1, 1, 0],
                  }}
                  transition={{
                    delay: 0.92,
                    duration: 0.85,
                    times: [0, 0.18, 1],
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
                    transition={{ delay: 0.38, duration: 0.58, ease: EASE_PREMIUM }}
                  />
                  <motion.path
                    d="M41.6 22.5H48.2V29.1"
                    stroke="#36e59c"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ delay: 0.72, duration: 0.28, ease: EASE_PREMIUM }}
                  />
                </motion.g>

                {/* Crisp upward breakout streak behind the launching arrow */}
                <motion.line
                  x1="33"
                  y1="36"
                  x2="58"
                  y2="-6"
                  stroke="#36e59c"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: [0, 0.85, 0], opacity: [0, 0.85, 0] }}
                  transition={{ delay: 1.02, duration: 0.65, ease: "easeOut" }}
                />
              </svg>
            </motion.div>

            {/* Brand wordmark fading smoothly under the emblem */}
            <motion.div
              className="as-splash-wordmark"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ delay: 0.5, duration: 0.55, ease: EASE_PREMIUM }}
            >
              <strong>AlphaSage</strong>
              <span>INVESTMENT INTELLIGENCE</span>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
