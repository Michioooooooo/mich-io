export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  banner_url?: string | null;
  bio: string | null;
  website: string | null;
  twitter_url?: string | null;
  github_url?: string | null;
  discord_url?: string | null;
  theme_bg_color?: string | null;
  theme_accent_color?: string | null;
  equipped_frame?: string | null;
  equipped_title?: string | null;
  is_pro?: boolean;
  created_at: string;
}

export interface Devlog {
  id: string;
  game_id: string;
  creator_id: string;
  title: string;
  version: string | null;
  content: string;
  category: 'update' | 'patch' | 'announcement' | 'major';
  created_at: string;
  creator?: Profile;
}

export interface Game {
  id: string;
  creator_id: string;
  title: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  genre: string;
  tags: string[];
  cover_url: string | null;
  screenshots: string[];
  is_published: boolean;
  dev_status?: 'released' | 'in_development' | 'prototype' | 'on_hold' | 'canceled';
  is_beta_locked?: boolean;
  beta_keys?: string[];
  is_verified?: boolean;
  is_banned?: boolean;
  ban_reason?: string | null;
  banned_at?: string | null;
  warning_message?: string | null;
  is_downtime?: boolean;
  downtime_reason?: string | null;
  downtime_estimated_end?: string | null;
  pricing_type: 'free' | 'pwyw' | 'paid';
  min_price: number;
  suggested_price: number;
  theme_bg_color: string;
  theme_text_color: string;
  theme_accent_color: string;
  theme_font?: string; // 'inter', 'press-start-2p', 'vt323', 'cinzel', 'orbitron', 'creepster', 'fredoka', 'bungee'
  theme_pattern?: string; // 'none', 'stars', 'cyber-grid', 'scanlines', 'dots', 'pixel-tiles', 'bricks', 'noise'
  theme_bg_image?: string | null;
  theme_bg_dim?: number; // 0 to 90 (% overlay darkening)
  theme_border_style?: string; // 'rounded', 'sharp', 'glow', 'glass'
  created_at: string;
  updated_at: string;
  creator?: Profile;
  files?: GameFile[];
  devlogs?: Devlog[];
}

export interface GameFile {
  id: string;
  game_id: string;
  display_name: string;
  file_url: string;
  file_size: number;
  platform: 'windows' | 'mac' | 'linux' | 'android' | 'web';
  is_web_playable: boolean;
  is_demo?: boolean;
  version: string;
  created_at: string;
}

export interface GameAchievement {
  id: string;
  game_id: string;
  creator_id: string;
  achievement_key: string;
  title: string;
  description: string;
  icon: string;
  rarity: 'bronze' | 'silver' | 'gold' | 'platinum';
  xp: number;
  is_secret: boolean;
  created_at: string;
}
