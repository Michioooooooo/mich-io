'use client';

export interface BetaConfig {
  isBetaLocked: boolean;
  betaKeys: string[];
}

const BETA_CONFIG_PREFIX = 'mich_beta_config_v1_';
const BETA_UNLOCKED_PREFIX = 'mich_unlocked_beta_v1_';

export function getGameBetaConfig(
  gameId: string,
  dbIsLocked?: boolean,
  dbKeys?: string[]
): BetaConfig {
  let isBetaLocked = !!dbIsLocked;
  let betaKeys = Array.isArray(dbKeys) ? dbKeys : [];

  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(BETA_CONFIG_PREFIX + gameId);
      if (raw) {
        const local = JSON.parse(raw) as BetaConfig;
        if (typeof local.isBetaLocked === 'boolean') {
          isBetaLocked = local.isBetaLocked;
        }
        if (Array.isArray(local.betaKeys) && local.betaKeys.length > 0) {
          betaKeys = local.betaKeys;
        }
      }
    } catch {}
  }

  return { isBetaLocked, betaKeys };
}

export function saveGameBetaConfig(
  gameId: string,
  isBetaLocked: boolean,
  betaKeys: string[]
) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      BETA_CONFIG_PREFIX + gameId,
      JSON.stringify({ isBetaLocked, betaKeys })
    );
  } catch {}
}

export function hasBetaAccess(gameId: string): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(BETA_UNLOCKED_PREFIX + gameId) === 'true';
}

export function verifyAndUnlockBetaKey(
  gameId: string,
  enteredKey: string,
  validKeys: string[]
): boolean {
  const clean = enteredKey.trim().toUpperCase();
  if (!clean || !Array.isArray(validKeys) || validKeys.length === 0) return false;

  const isMatch = validKeys.some((k) => k.trim().toUpperCase() === clean);
  if (isMatch && typeof window !== 'undefined') {
    localStorage.setItem(BETA_UNLOCKED_PREFIX + gameId, 'true');
  }
  return isMatch;
}

export function generateRandomBetaKey(prefix: string = 'BETA'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${code}`;
}
