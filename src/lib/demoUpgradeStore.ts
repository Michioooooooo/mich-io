'use client';

const PREFIX = 'mich_game_demo_mode_';

export function getGameDemoEnabled(
  gameId: string,
  dbAllowDemo?: boolean | null
): boolean {
  let hasLocal = false;
  let localVal = false;

  if (typeof window !== 'undefined' && gameId) {
    try {
      const raw = localStorage.getItem(PREFIX + gameId);
      if (raw !== null) {
        hasLocal = true;
        localVal = raw === 'true';
      }
    } catch {}
  }

  if (hasLocal) return localVal;
  return Boolean(dbAllowDemo);
}

export function saveGameDemoEnabled(gameId: string, enabled: boolean): void {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(PREFIX + gameId, String(Boolean(enabled)));
    window.dispatchEvent(new CustomEvent('mich-demo-updated'));
  } catch {}
}

const DEMO_FILES_PREFIX = 'mich_game_demo_files_';

export function getDemoFileMap(gameId: string): Record<string, boolean> {
  if (typeof window === 'undefined' || !gameId) return {};
  try {
    const raw = localStorage.getItem(DEMO_FILES_PREFIX + gameId);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function setDemoFileOverride(gameId: string, fileId: string, isDemo: boolean): void {
  if (typeof window === 'undefined' || !gameId || !fileId) return;
  try {
    const map = getDemoFileMap(gameId);
    map[fileId] = Boolean(isDemo);
    localStorage.setItem(DEMO_FILES_PREFIX + gameId, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent('mich-demo-updated'));
  } catch {}
}

export function isFileMarkedDemo(
  file: { id?: string; is_demo?: boolean | null; display_name?: string | null },
  gameId?: string
): boolean {
  if (gameId && file.id) {
    const map = getDemoFileMap(gameId);
    if (typeof map[file.id] === 'boolean') return map[file.id];
  }
  if (typeof file.is_demo === 'boolean') return file.is_demo;
  return Boolean(file.display_name && /^\[DEMO\]/i.test(file.display_name.trim()));
}

export const DEMO_UPGRADE_SNIPPET = `// 1. Vollversion-Status von mich.io empfangen:
window.addEventListener('message', (event) => {
  if (event.data?.type === 'MICH_OWNERSHIP_STATUS') {
    if (event.data.hasFullVersion) {
      // Spieler hat gekauft -> Level 2+ freischalten!
      window.FULL_VERSION_UNLOCKED = true;
    }
  }
});

// 2. Beim Start Status abfragen:
window.parent.postMessage({ type: 'MICH_CHECK_OWNERSHIP' }, '*');

// 3. Wenn Spieler z. B. Level 2 erreicht (Upgrade-Dialog öffnen):
function openMichUpgradeCheckout() {
  window.parent.postMessage({ type: 'MICH_OPEN_CHECKOUT' }, '*');
}`;
