'use client';

import React, { useState, useEffect, ReactNode } from 'react';
import {
  THEME_FONTS,
  THEME_BORDER_STYLES,
  getPatternStyles,
} from '@/lib/themeStyles';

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
      }
    } catch {}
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
      className={`transition-colors duration-300 pb-20 theme-${borderStyle}`}
      data-theme-font={font}
      data-theme-border={borderStyle}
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
      `}</style>
      {children}
    </div>
  );
}
