'use client';

import React, { useState, useEffect, ReactNode } from 'react';
import {
  THEME_FONTS,
  THEME_BORDER_STYLES,
  ButtonStyleId,
  fetchGameButtonStyle,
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
      }
    } catch {}
    fetchGameButtonStyle(createClient(), gameId).then((styleId) => {
      if (styleId) setButtonStyle(styleId);
    });
    const onBtnUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ gameId: string; styleId: ButtonStyleId }>).detail;
      if (detail?.gameId === gameId && detail.styleId) setButtonStyle(detail.styleId);
    };
    window.addEventListener('mich-button-style-updated', onBtnUpdate);
    return () => window.removeEventListener('mich-button-style-updated', onBtnUpdate);
  }, [gameId]);

  const activeFont = THEME_FONTS.find((f) => f.id === font) || THEME_FONTS[0];
  const activeBorder =
    THEME_BORDER_STYLES.find((b) => b.id === borderStyle) || THEME_BORDER_STYLES[0];

  const patternStyles = getPatternStyles(pattern, bgImage, bgDim);

  return (
    <div
      style={{
        backgroundColor: bgColor,
        color: textColor,
        minHeight: '100vh',
        ...patternStyles,
      }}
      className={`transition-colors duration-300 pb-20 theme-${borderStyle} btn-style-${buttonStyle}`}
      data-theme-font={font}
      data-theme-border={borderStyle}
      data-button-style={buttonStyle}
    >
      <style jsx global>{`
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
      `}</style>
      {children}
    </div>
  );
}
