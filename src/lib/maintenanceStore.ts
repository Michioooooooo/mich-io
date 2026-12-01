import fs from 'fs';
import path from 'path';

export interface MaintenanceState {
  enabled: boolean;
  message: string;
  estimatedEnd: string;
  updatedAt: string;
}

const DEFAULT_STATE: MaintenanceState = {
  enabled: false,
  message:
    'Wir führen gerade geplante Wartungsarbeiten an mich.io durch. Bitte schau in Kürze wieder vorbei!',
  estimatedEnd: '',
  updatedAt: '',
};

let memoryState: MaintenanceState = { ...DEFAULT_STATE };

function getCandidatePaths(): string[] {
  return [
    path.join(/*turbopackIgnore: true*/ process.cwd(), '.mich-maintenance.json'),
    path.join(/*turbopackIgnore: true*/ '/tmp', '.mich-maintenance.json'),
  ];
}

export function readMaintenanceState(): MaintenanceState {
  for (const p of getCandidatePaths()) {
    try {
      if (fs.existsSync(/*turbopackIgnore: true*/ p)) {
        const raw = fs.readFileSync(/*turbopackIgnore: true*/ p, 'utf8');
        const parsed = JSON.parse(raw);
        memoryState = {
          enabled: Boolean(parsed.enabled),
          message: parsed.message || DEFAULT_STATE.message,
          estimatedEnd: parsed.estimatedEnd || '',
          updatedAt: parsed.updatedAt || '',
        };
        return memoryState;
      }
    } catch {}
  }
  return memoryState;
}

export function writeMaintenanceState(next: Partial<MaintenanceState>): MaintenanceState {
  const current = readMaintenanceState();
  const updated: MaintenanceState = {
    enabled: next.enabled !== undefined ? Boolean(next.enabled) : current.enabled,
    message: next.message !== undefined ? String(next.message) : current.message,
    estimatedEnd:
      next.estimatedEnd !== undefined ? String(next.estimatedEnd) : current.estimatedEnd,
    updatedAt: new Date().toISOString(),
  };
  memoryState = updated;

  for (const p of getCandidatePaths()) {
    try {
      fs.writeFileSync(/*turbopackIgnore: true*/ p, JSON.stringify(updated, null, 2), 'utf8');
      break;
    } catch {}
  }
  return updated;
}
