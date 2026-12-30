import { CareerState } from './types';

const STORAGE_KEY = 'rfc_career_save_v1';
const SCHEMA_VERSION = 1;

export interface SaveSummary {
  exists: boolean;
  playerName?: string;
  clubName?: string;
  seasonLabel?: string;
  currentDate?: string;
  lastSavedAt?: string;
  sizeKb?: number;
}

export function saveCareer(state: CareerState): { ok: boolean; error?: string; savedAt: string } {
  const savedAt = new Date().toISOString();
  try {
    const payload: CareerState = { ...state, version: SCHEMA_VERSION, lastSavedAt: savedAt };
    const serialized = JSON.stringify(payload);
    localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true, savedAt };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Erro ao guardar carreira localmente.',
      savedAt,
    };
  }
}

export function loadCareer(): CareerState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CareerState;
    if (!parsed || !parsed.player || !Array.isArray(parsed.clubs) || parsed.clubs.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getSaveSummary(): SaveSummary {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { exists: false };
    const parsed = JSON.parse(raw) as CareerState;
    if (!parsed?.player) return { exists: false };
    const club = parsed.clubs.find((c) => c.id === parsed.player.clubId);
    return {
      exists: true,
      playerName: parsed.player.name,
      clubName: club?.name ?? 'Sem clube',
      seasonLabel: parsed.seasonLabel,
      currentDate: parsed.currentDate,
      lastSavedAt: parsed.lastSavedAt,
      sizeKb: Math.round((raw.length / 1024) * 10) / 10,
    };
  } catch {
    return { exists: false };
  }
}

export function deleteCareerSave(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage restriction errors
  }
}

export function exportCareerJson(state: CareerState): string {
  return JSON.stringify(state, null, 2);
}

export function importCareerJson(rawJson: string): { ok: boolean; state?: CareerState; error?: string } {
  try {
    const parsed = JSON.parse(rawJson) as CareerState;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.player ||
      !parsed.player.name ||
      !Array.isArray(parsed.clubs) ||
      parsed.clubs.length < 10 ||
      !Array.isArray(parsed.fixtures)
    ) {
      return { ok: false, error: 'Ficheiro de salvaguarda inválido ou incompleto.' };
    }
    return { ok: true, state: { ...parsed, lastSavedAt: new Date().toISOString() } };
  } catch {
    return { ok: false, error: 'Não foi possível ler o ficheiro JSON.' };
  }
}
