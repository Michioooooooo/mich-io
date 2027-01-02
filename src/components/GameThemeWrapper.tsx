'use client';

import React, { useState, useEffect, ReactNode } from 'react';
import {
  THEME_FONTS,
  THEME_BORDER_STYLES,
  ButtonStyleId,
  PlayerFrameId,
  BadgeStyleId,
  fetchGameButtonStyle,
  fetchGameUiStyles,
  getPatternStyles,
} from '@/lib/themeStyles';
import { createClient } from '@/lib/supabase/client';

interface GameThemeWrapperProps {
  gameId: string;
  initialBgColor?: string;
  initialTextColor?: string;
  initialAccentColor?: string;
  initialFont?: string;
  initialPattern?: string;
  initialBgImage?: string | null;
  initialBgDim?: number;
  initialBorderStyle?: string;
  children: ReactNode;
}

export default function GameThemeWrapper({
  gameId,
  initialBgColor = '#0f172a',
  initialTextColor = '#f8fafc',
  initialAccentColor = '#fa5c5c',
  initialFont = 'inter',
  initialPattern = 'none',
  initialBgImage = null,
  initialBgDim = 0,
  initialBorderStyle = 'rounded',
  children,
}: GameThemeWrapperProps) {
  const [bgColor, setBgColor] = useState(initialBgColor);
  const [textColor, setTextColor] = useState(initialTextColor);
  const [accentColor, setAccentColor] = useState(initialAccentColor);
  const [font, setFont] = useState(initialFont);
  const [pattern, setPattern] = useState(initialPattern);
  const [bgImage, setBgImage] = useState(initialBgImage);
  const [bgDim, setBgDim] = useState(initialBgDim);
  const [borderStyle, setBorderStyle] = useState(initialBorderStyle);
  const [buttonStyle, setButtonStyle] = useState<ButtonStyleId>('arcade-block');
  const [playerFrame, setPlayerFrame] = useState<PlayerFrameId>('standard');
  const [badgeStyle, setBadgeStyle] = useState<BadgeStyleId>('arcade-stamp');

  // Check localStorage for offline/immediate theme fallback
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(`mich_game_theme_${gameId}`);
      if (raw) {
        const local = JSON.parse(raw);
        if (local.bgColor) setBgColor(local.bgColor);
        if (local.textColor) setTextColor(local.textColor);
        if (local.accentColor) setAccentColor(local.accentColor);
        if (local.themeFont) setFont(local.themeFont);
        if (local.themePattern) setPattern(local.themePattern);
        if (local.themeBgImage !== undefined) setBgImage(local.themeBgImage);
        if (local.themeBgDim !== undefined) setBgDim(local.themeBgDim);
        if (local.themeBorderStyle) setBorderStyle(local.themeBorderStyle);
        if (local.buttonStyle) setButtonStyle(local.buttonStyle as ButtonStyleId);
        if (local.playerFrame) setPlayerFrame(local.playerFrame as PlayerFrameId);
        if (local.badgeStyle) setBadgeStyle(local.badgeStyle as BadgeStyleId);
      }
    } catch {}
    fetchGameButtonStyle(createClient(), gameId).then((styleId) => {
      if (styleId) setButtonStyle(styleId);
    });
    fetchGameUiStyles(createClient(), gameId).then((styles) => {
      if (styles.playerFrame) setPlayerFrame(styles.playerFrame);
      if (styles.badgeStyle) setBadgeStyle(styles.badgeStyle);
    });
    const onBtnUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ gameId: string; styleId: ButtonStyleId }>).detail;
      if (detail?.gameId === gameId && detail.styleId) setButtonStyle(detail.styleId);
    };
    const onUiUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{
        gameId: string;
        styles: { buttonStyle: ButtonStyleId; playerFrame: PlayerFrameId; badgeStyle: BadgeStyleId };
      }>).detail;
      if (detail?.gameId === gameId && detail.styles) {
        setButtonStyle(detail.styles.buttonStyle);
        setPlayerFrame(detail.styles.playerFrame);
        setBadgeStyle(detail.styles.badgeStyle);
      }
    };
    window.addEventListener('mich-button-style-updated', onBtnUpdate);
    window.addEventListener('mich-ui-styles-updated', onUiUpdate);
    return () => {
      window.removeEventListener('mich-button-style-updated', onBtnUpdate);
      window.removeEventListener('mich-ui-styles-updated', onUiUpdate);
    };
  }, [gameId]);

  const activeFont = THEME_FONTS.find((f) => f.id === font) || THEME_FONTS[0];
  const activeBorder =
    THEME_BORDER_STYLES.find((b) => b.id === borderStyle) || THEME_BORDER_STYLES[0];

  const isBlackHole = pattern === 'black-hole';
  const patternStyles = isBlackHole ? getPatternStyles('none', bgImage, bgDim) : getPatternStyles(pattern, bgImage, bgDim);

  return (
    <div
      style={{
        backgroundColor: isBlackHole ? '#020206' : bgColor,
        color: textColor,
        minHeight: '100vh',
        ...patternStyles,
      }}
      className={`relative overflow-x-hidden transition-colors duration-300 pb-20 theme-${borderStyle} btn-style-${buttonStyle} player-frame-${playerFrame} badge-style-${badgeStyle} ${
        isBlackHole ? 'pattern-black-hole' : ''
      }`}
      data-theme-font={font}
      data-theme-border={borderStyle}
      data-theme-pattern={pattern}
      data-button-style={buttonStyle}
      data-player-frame={playerFrame}
      data-badge-style={badgeStyle}
    >
      {isBlackHole && (
        <div
          aria-hidden="true"
          className="black-hole-scene pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          {/* Deep space starfield layers */}
          <div className="black-hole-stars" />
          <div className="black-hole-stars black-hole-stars-far" />

          {/* Nebula / gravitational distortion haze */}
          <div className="black-hole-nebula" />

          {/* Central Singularity & Accretion Disk Assembly */}
          <div className="black-hole-core-wrap">
            {/* Upper & lower gravitationally lensed glow arcs */}
            <div className="black-hole-lens-arc black-hole-lens-top" />
            <div className="black-hole-lens-arc black-hole-lens-bottom" />

            {/* Outer swirling accretion disk */}
            <div className="black-hole-disk-tilt">
              <div className="black-hole-disk-outer" />
              <div className="black-hole-disk-inner" />
            </div>

            {/* Orbiting matter particles */}
            <div className="black-hole-orbit">
              <span className="bh-particle bh-p1" />
              <span className="bh-particle bh-p2" />
              <span className="bh-particle bh-p3" />
              <span className="bh-particle bh-p4" />
            </div>

            {/* Event horizon pitch-black core with photon ring */}
            <div className="black-hole-horizon" />
          </div>
        </div>
      )}

      <style jsx global>{`
        /* --- SCHWARZES LOCH THEME ANIMATIONS --- */
        .pattern-black-hole .game-card-theme {
          background-color: rgba(6, 5, 14, 0.78) !important;
          border-color: rgba(255, 140, 50, 0.32) !important;
          backdrop-filter: blur(18px) !important;
          box-shadow: 0 18px 50px rgba(0, 0, 0, 0.78), 0 0 28px rgba(255, 122, 24, 0.14) !important;
        }
        .black-hole-scene {
          background: radial-gradient(
            circle at 50% 42%,
            #09040f 0%,
            #04020a 42%,
            #010104 100%
          );
        }
        .black-hole-stars {
          position: absolute;
          inset: -20%;
          background-image:
            radial-gradient(2px 2px at 14% 22%, rgba(255, 255, 255, 0.9), transparent),
            radial-gradient(1.5px 1.5px at 31% 74%, rgba(255, 224, 178, 0.8), transparent),
            radial-gradient(1.5px 1.5px at 56% 18%, rgba(216, 180, 254, 0.85), transparent),
            radial-gradient(2px 2px at 78% 64%, rgba(255, 255, 255, 0.85), transparent),
            radial-gradient(1.5px 1.5px at 89% 28%, rgba(186, 230, 253, 0.8), transparent),
            radial-gradient(1px 1px at 22% 52%, rgba(255, 255, 255, 0.75), transparent),
            radial-gradient(1.5px 1.5px at 67% 84%, rgba(255, 210, 145, 0.8), transparent),
            radial-gradient(1px 1px at 43% 38%, rgba(255, 255, 255, 0.7), transparent),
            radial-gradient(1.5px 1.5px at 8% 82%, rgba(221, 214, 254, 0.8), transparent),
            radial-gradient(1px 1px at 93% 79%, rgba(255, 255, 255, 0.75), transparent);
          background-size: 520px 520px;
          animation: bhStarsDrift 65s linear infinite;
          opacity: 0.78;
        }
        .black-hole-stars-far {
          background-size: 320px 320px;
          opacity: 0.42;
          animation: bhStarsDrift 110s linear infinite reverse;
        }
        .black-hole-nebula {
          position: absolute;
          left: 50%;
          top: 42%;
          width: min(980px, 125vw);
          height: min(640px, 95vw);
          transform: translate(-50%, -50%);
          border-radius: 9999px;
          background:
            radial-gradient(ellipse at 50% 50%, rgba(255, 130, 35, 0.24) 0%, rgba(147, 51, 234, 0.14) 36%, rgba(14, 6, 30, 0) 70%);
          filter: blur(42px);
          animation: bhNebulaPulse 9s ease-in-out infinite;
        }
        .black-hole-core-wrap {
          position: absolute;
          left: 50%;
          top: 42%;
          width: min(560px, 86vw);
          height: min(560px, 86vw);
          transform: translate(-50%, -50%);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .black-hole-disk-tilt {
          position: absolute;
          width: 100%;
          height: 100%;
          transform: rotate(-14deg) scaleY(0.28);
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
        }
        .black-hole-disk-outer {
          position: absolute;
          width: 100%;
          height: 100%;
          border-radius: 9999px;
          background: conic-gradient(
            from 0deg,
            rgba(255, 122, 24, 0.08) 0deg,
            rgba(255, 198, 120, 0.92) 55deg,
            rgba(255, 115, 24, 0.8) 125deg,
            rgba(168, 85, 247, 0.45) 185deg,
            rgba(255, 165, 70, 0.9) 255deg,
            rgba(255, 235, 190, 0.95) 315deg,
            rgba(255, 122, 24, 0.08) 360deg
          );
          filter: blur(14px);
          -webkit-mask-image: radial-gradient(circle, transparent 30%, #000 44%, #000 66%, transparent 74%);
          mask-image: radial-gradient(circle, transparent 30%, #000 44%, #000 66%, transparent 74%);
          animation: bhDiskSpin 14s linear infinite;
          opacity: 0.92;
        }
        .black-hole-disk-inner {
          position: absolute;
          width: 78%;
          height: 78%;
          border-radius: 9999px;
          background: conic-gradient(
            from 90deg,
            rgba(255, 244, 214, 0.98) 0deg,
            rgba(255, 145, 30, 0.72) 85deg,
            rgba(255, 250, 235, 0.95) 180deg,
            rgba(249, 115, 22, 0.65) 265deg,
            rgba(255, 244, 214, 0.98) 360deg
          );
          filter: blur(5px);
          -webkit-mask-image: radial-gradient(circle, transparent 34%, #000 46%, #000 66%, transparent 74%);
          mask-image: radial-gradient(circle, transparent 34%, #000 46%, #000 66%, transparent 74%);
          animation: bhDiskSpin 7.5s linear infinite;
          opacity: 0.95;
        }
        .black-hole-lens-arc {
          position: absolute;
          width: 58%;
          height: 58%;
          border-radius: 9999px;
          filter: blur(7px);
          transform: rotate(-14deg);
          opacity: 0.72;
        }
        .black-hole-lens-top {
          background: conic-gradient(
            from 200deg,
            transparent 0deg,
            rgba(255, 185, 95, 0.85) 60deg,
            rgba(255, 245, 220, 0.95) 120deg,
            rgba(255, 122, 24, 0.75) 180deg,
            transparent 215deg
          );
          -webkit-mask-image: radial-gradient(circle, transparent 54%, #000 60%, #000 69%, transparent 74%);
          mask-image: radial-gradient(circle, transparent 54%, #000 60%, #000 69%, transparent 74%);
          animation: bhLensShimmer 6s ease-in-out infinite;
        }
        .black-hole-lens-bottom {
          background: conic-gradient(
            from 20deg,
            transparent 0deg,
            rgba(168, 85, 247, 0.55) 55deg,
            rgba(255, 165, 70, 0.85) 115deg,
            rgba(255, 122, 24, 0.45) 170deg,
            transparent 205deg
          );
          -webkit-mask-image: radial-gradient(circle, transparent 54%, #000 60%, #000 68%, transparent 74%);
          mask-image: radial-gradient(circle, transparent 54%, #000 60%, #000 68%, transparent 74%);
          animation: bhLensShimmer 8s ease-in-out infinite reverse;
        }
        .black-hole-horizon {
          position: relative;
          width: 39%;
          height: 39%;
          border-radius: 9999px;
          background: radial-gradient(circle at 50% 50%, #000000 72%, #050208 92%, #180904 100%);
          box-shadow:
            0 0 0 2px rgba(255, 232, 185, 0.85),
            0 0 20px 3px rgba(255, 145, 45, 0.85),
            0 0 58px 14px rgba(255, 110, 20, 0.42),
            0 0 110px 32px rgba(126, 34, 206, 0.25),
            inset 0 0 36px 12px #000000;
          animation: bhHorizonPulse 5s ease-in-out infinite;
        }
        .black-hole-orbit {
          position: absolute;
          width: 72%;
          height: 72%;
          transform: rotate(-14deg) scaleY(0.32);
          animation: bhDiskSpin 10s linear infinite;
        }
        .bh-particle {
          position: absolute;
          width: 5px;
          height: 5px;
          border-radius: 9999px;
          background: #fff3d6;
          box-shadow: 0 0 10px 2px #ff8a1f;
        }
        .bh-p1 { top: 4%; left: 50%; }
        .bh-p2 { bottom: 6%; left: 48%; width: 4px; height: 4px; background: #e9d5ff; box-shadow: 0 0 10px 2px #a855f7; }
        .bh-p3 { top: 48%; left: 2%; width: 6px; height: 6px; }
        .bh-p4 { top: 52%; right: 3%; width: 4px; height: 4px; }

        @keyframes bhDiskSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes bhStarsDrift {
          from { transform: translate3d(0, 0, 0); }
          to { transform: translate3d(-40px, 28px, 0); }
        }
        @keyframes bhNebulaPulse {
          0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.85; }
          50% { transform: translate(-50%, -50%) scale(1.08); opacity: 1; }
        }
        @keyframes bhLensShimmer {
          0%, 100% { opacity: 0.62; }
          50% { opacity: 0.88; }
        }
        @keyframes bhHorizonPulse {
          0%, 100% {
            box-shadow:
              0 0 0 2px rgba(255, 232, 185, 0.82),
              0 0 20px 3px rgba(255, 145, 45, 0.8),
              0 0 58px 14px rgba(255, 110, 20, 0.4),
              0 0 110px 32px rgba(126, 34, 206, 0.24),
              inset 0 0 36px 12px #000000;
          }
          50% {
            box-shadow:
              0 0 0 2.5px rgba(255, 244, 214, 0.96),
              0 0 28px 5px rgba(255, 158, 56, 0.95),
              0 0 74px 20px rgba(255, 115, 24, 0.54),
              0 0 132px 38px rgba(147, 51, 234, 0.34),
              inset 0 0 36px 12px #000000;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .black-hole-stars,
          .black-hole-nebula,
          .black-hole-disk-outer,
          .black-hole-disk-inner,
          .black-hole-lens-top,
          .black-hole-lens-bottom,
          .black-hole-horizon,
          .black-hole-orbit {
            animation: none !important;
          }
        }

        .game-title-custom {
          font-family: ${activeFont.fontFamily} !important;
        }
        .theme-sharp .game-card-theme {
          border-radius: 0px !important;
          border-width: 2px !important;
          border-color: rgba(255, 255, 255, 0.25) !important;
          box-shadow: none !important;
        }
        .theme-glow .game-card-theme {
          border-radius: 1rem !important;
          border-color: ${accentColor}80 !important;
          box-shadow: 0 0 30px ${accentColor}25 !important;
        }
        .theme-glass .game-card-theme {
          border-radius: 1.5rem !important;
          border-color: rgba(255, 255, 255, 0.18) !important;
          background-color: rgba(255, 255, 255, 0.04) !important;
          backdrop-filter: blur(24px) !important;
        }

        /* 5 Custom Button & UI Templates */
        .btn-style-arcade-block .mich-arcade-hub button,
        .btn-style-arcade-block .mich-arcade-hub a[class*="px-"] {
          border-radius: 2px !important;
          box-shadow: 4px 4px 0 0 rgba(0, 0, 0, 0.85) !important;
        }
        .btn-style-neon-pill .mich-arcade-hub button,
        .btn-style-neon-pill .mich-arcade-hub a[class*="px-"] {
          border-radius: 9999px !important;
          box-shadow: 0 0 18px ${accentColor}66 !important;
          transition: transform 0.18s ease, box-shadow 0.18s ease !important;
        }
        .btn-style-neon-pill .mich-arcade-hub button:hover {
          transform: scale(1.03);
          box-shadow: 0 0 26px ${accentColor}aa !important;
        }
        .btn-style-glass-modern .mich-arcade-hub button,
        .btn-style-glass-modern .mich-arcade-hub a[class*="px-"] {
          border-radius: 16px !important;
          backdrop-filter: blur(16px) !important;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 8px 24px rgba(0, 0, 0, 0.35) !important;
        }
        .btn-style-pixel-retro .mich-arcade-hub button,
        .btn-style-pixel-retro .mich-arcade-hub a[class*="px-"] {
          border-radius: 0px !important;
          font-family: 'Press Start 2P', monospace !important;
          letter-spacing: 0.04em !important;
          box-shadow: inset -3px -3px 0 0 rgba(0, 0, 0, 0.45), inset 3px 3px 0 0 rgba(255, 255, 255, 0.25) !important;
        }
        .btn-style-royal-gold .mich-arcade-hub button,
        .btn-style-royal-gold .mich-arcade-hub a[class*="px-"] {
          border-radius: 4px !important;
          transform: skewX(-6deg);
          border-color: #fbbf24 !important;
          box-shadow: 4px 4px 0 0 #fbbf24 !important;
        }

        /* 5 Custom Player Frame Templates */
        .player-frame-arcade .mich-arcade-hub iframe {
          border: 6px solid #facc15 !important;
          box-shadow: 0 0 0 4px #000, 0 0 36px rgba(250, 204, 21, 0.35) !important;
        }
        .player-frame-gameboy .mich-arcade-hub iframe {
          border: 10px solid #a1a1aa !important;
          border-radius: 16px !important;
          box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.5), 0 0 0 3px #27272a !important;
        }
        .player-frame-hud .mich-arcade-hub iframe {
          border: 3px solid #22d3ee !important;
          box-shadow: 0 0 28px rgba(34, 211, 238, 0.4), inset 0 0 18px rgba(34, 211, 238, 0.18) !important;
        }
        .player-frame-vhs .mich-arcade-hub iframe {
          border: 6px solid #f43f5e !important;
          border-radius: 12px !important;
          filter: contrast(1.06) saturate(1.1);
          box-shadow: 0 0 26px rgba(244, 63, 94, 0.35) !important;
        }

        /* 5 Custom Badge & Sticker Templates */
        .badge-style-comic-sticker .mich-arcade-hub span[class*="uppercase"][class*="px-"] {
          border-radius: 6px !important;
          border: 2px solid #fff !important;
          transform: rotate(-2deg);
          box-shadow: 3px 3px 0 0 #000 !important;
        }
        .badge-style-holo-chip .mich-arcade-hub span[class*="uppercase"][class*="px-"] {
          border-radius: 9999px !important;
          border: 1px solid rgba(34, 211, 238, 0.75) !important;
          box-shadow: 0 0 12px rgba(34, 211, 238, 0.4) !important;
        }
        .badge-style-gold-plaque .mich-arcade-hub span[class*="uppercase"][class*="px-"] {
          border-radius: 2px !important;
          border: 2px solid #fbbf24 !important;
          box-shadow: 0 0 12px rgba(251, 191, 36, 0.3) !important;
        }
        .badge-style-clean-minimal .mich-arcade-hub span[class*="uppercase"][class*="px-"] {
          border-radius: 8px !important;
          box-shadow: none !important;
          border-width: 1px !important;
        }
      `}</style>
      <div className={isBlackHole ? 'relative z-10' : undefined}>{children}</div>
    </div>
  );
}
