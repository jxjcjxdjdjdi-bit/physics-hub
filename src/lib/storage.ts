import type {
  ProgressState,
  TemplateTrainerStats,
  TrainerProgress,
} from '../types/physics';
import { createEmptyTrainerProgress } from './trainer';
import type { NmtStorageAdapter } from './embed';

export const DEFAULT_STORAGE_PREFIX = 'nmt_physics_';
const PROGRESS_KEY_SUFFIX = 'templates_progress_v1';
const TRAINER_KEY_SUFFIX = 'trainer_progress_v1';

const STORAGE_KEY = `${DEFAULT_STORAGE_PREFIX}${PROGRESS_KEY_SUFFIX}`;
const TRAINER_STORAGE_KEY = `${DEFAULT_STORAGE_PREFIX}${TRAINER_KEY_SUFFIX}`;
const CLOUD_PROGRESS_KEY = 'nmt_phy_progress_v1';
const CLOUD_TRAINER_KEY = 'nmt_phy_trainer_v1';

export function getProgressStorageKey(prefix = DEFAULT_STORAGE_PREFIX): string {
  return `${prefix}${PROGRESS_KEY_SUFFIX}`;
}

export function getTrainerStorageKey(prefix = DEFAULT_STORAGE_PREFIX): string {
  return `${prefix}${TRAINER_KEY_SUFFIX}`;
}

interface TelegramCloudStorage {
  getItem: (
    key: string,
    cb: (err: string | null, value?: string) => void,
  ) => void;
  setItem: (
    key: string,
    value: string,
    cb?: (err: string | null, stored?: boolean) => void,
  ) => void;
}

interface TelegramWebAppLike {
  ready?: () => void;
  expand?: () => void;
  CloudStorage?: TelegramCloudStorage;
  colorScheme?: 'light' | 'dark';
  platform?: string;
}

function getTelegramWebApp(): TelegramWebAppLike | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    Telegram?: { WebApp?: TelegramWebAppLike };
  };
  return w.Telegram?.WebApp ?? null;
}

export function isTelegramMiniApp(): boolean {
  const tg = getTelegramWebApp();
  return Boolean(tg && (tg.CloudStorage || tg.platform));
}

export function initTelegramMiniApp(): boolean {
  const tg = getTelegramWebApp();
  if (!tg) return false;
  try {
    tg.ready?.();
    tg.expand?.();
    return Boolean(tg.CloudStorage);
  } catch {
    return false;
  }
}

export function createEmptyProgress(): ProgressState {
  return {
    version: 1,
    completedTestIds: [],
    learnedTemplateIds: [],
    updatedAt: new Date().toISOString(),
  };
}

export function sanitizeProgressState(
  rawObj: Partial<ProgressState> | null | undefined,
  validTestIds: Set<string>,
  validTemplateIds: Set<string>,
): ProgressState {
  if (!rawObj || typeof rawObj !== 'object') return createEmptyProgress();
  const completedTestIds = Array.isArray(rawObj.completedTestIds)
    ? Array.from(
        new Set(
          rawObj.completedTestIds.filter(
            (id): id is string => typeof id === 'string' && validTestIds.has(id),
          ),
        ),
      )
    : [];
  const learnedTemplateIds = Array.isArray(rawObj.learnedTemplateIds)
    ? Array.from(
        new Set(
          rawObj.learnedTemplateIds.filter(
            (id): id is string =>
              typeof id === 'string' && validTemplateIds.has(id),
          ),
        ),
      )
    : [];
  return {
    version: 1,
    completedTestIds,
    learnedTemplateIds,
    updatedAt:
      typeof rawObj.updatedAt === 'string'
        ? rawObj.updatedAt
        : new Date().toISOString(),
  };
}

export function sanitizeTrainerProgress(
  rawObj: Partial<TrainerProgress> | null | undefined,
  validTemplateIds: Set<string>,
): TrainerProgress {
  if (!rawObj || typeof rawObj !== 'object') return createEmptyTrainerProgress();

  const templateStats: Record<string, TemplateTrainerStats> = {};
  if (rawObj.templateStats && typeof rawObj.templateStats === 'object') {
    for (const [tplId, st] of Object.entries(rawObj.templateStats)) {
      if (!validTemplateIds.has(tplId) || !st || typeof st !== 'object') continue;
      const attempts =
        typeof st.attempts === 'number' && Number.isFinite(st.attempts)
          ? Math.max(0, Math.floor(st.attempts))
          : 0;
      const correct =
        typeof st.correct === 'number' && Number.isFinite(st.correct)
          ? Math.max(0, Math.min(attempts, Math.floor(st.correct)))
          : 0;
      if (attempts > 0) {
        templateStats[tplId] = {
          attempts,
          correct,
          lastAnsweredAt:
            typeof st.lastAnsweredAt === 'string'
              ? st.lastAnsweredAt
              : new Date().toISOString(),
        };
      }
    }
  }

  const variantAnswers: Record<string, Record<string, number>> = {};
  if (rawObj.variantAnswers && typeof rawObj.variantAnswers === 'object') {
    for (const [testId, slotMap] of Object.entries(rawObj.variantAnswers)) {
      if (!testId || !slotMap || typeof slotMap !== 'object') continue;
      const cleanSlots: Record<string, number> = {};
      for (const [slotKey, ansVal] of Object.entries(slotMap)) {
        if (
          typeof ansVal === 'number' &&
          Number.isInteger(ansVal) &&
          ansVal >= 0 &&
          ansVal <= 3
        ) {
          cleanSlots[slotKey] = ansVal;
        }
      }
      if (Object.keys(cleanSlots).length > 0) {
        variantAnswers[testId] = cleanSlots;
      }
    }
  }

  return {
    score:
      typeof rawObj.score === 'number' && Number.isFinite(rawObj.score)
        ? Math.max(0, Math.floor(rawObj.score))
        : 0,
    streak:
      typeof rawObj.streak === 'number' && Number.isFinite(rawObj.streak)
        ? Math.max(0, Math.floor(rawObj.streak))
        : 0,
    bestStreak:
      typeof rawObj.bestStreak === 'number' && Number.isFinite(rawObj.bestStreak)
        ? Math.max(0, Math.floor(rawObj.bestStreak))
        : 0,
    totalAnswered:
      typeof rawObj.totalAnswered === 'number' &&
      Number.isFinite(rawObj.totalAnswered)
        ? Math.max(0, Math.floor(rawObj.totalAnswered))
        : 0,
    totalCorrect:
      typeof rawObj.totalCorrect === 'number' &&
      Number.isFinite(rawObj.totalCorrect)
        ? Math.max(0, Math.floor(rawObj.totalCorrect))
        : 0,
    solvedTaskIds: Array.isArray(rawObj.solvedTaskIds)
      ? Array.from(
          new Set(
            rawObj.solvedTaskIds.filter(
              (id): id is string => typeof id === 'string',
            ),
          ),
        )
      : [],
    templateStats,
    variantAnswers,
    updatedAt:
      typeof rawObj.updatedAt === 'string'
        ? rawObj.updatedAt
        : new Date().toISOString(),
  };
}

export function loadProgress(
  validTestIds: Set<string>,
  validTemplateIds: Set<string>,
): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return sanitizeProgressState(parsed, validTestIds, validTemplateIds);
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
  saveCloudItem(
    CLOUD_PROGRESS_KEY,
    JSON.stringify({
      c: state.completedTestIds,
      l: state.learnedTemplateIds,
      u: state.updatedAt,
    }),
  );
}

export function loadTrainerProgress(
  validTemplateIds: Set<string>,
): TrainerProgress {
  try {
    const raw = localStorage.getItem(TRAINER_STORAGE_KEY);
    if (!raw) return createEmptyTrainerProgress();
    const parsed = JSON.parse(raw) as Partial<TrainerProgress>;
    return sanitizeTrainerProgress(parsed, validTemplateIds);
  } catch {
    return createEmptyTrainerProgress();
  }
}

function packTrainerForCloud(state: TrainerProgress): string {
  const statsCompact: Record<string, [number, number]> = {};
  for (const [k, v] of Object.entries(state.templateStats)) {
    statsCompact[k] = [v.attempts, v.correct];
  }
  const payload: {
    sc: number;
    st: number;
    bs: number;
    ta: number;
    tc: number;
    ok: string[];
    ts: Record<string, [number, number]>;
    va?: Record<string, Record<string, number>>;
    u: string;
  } = {
    sc: state.score,
    st: state.streak,
    bs: state.bestStreak,
    ta: state.totalAnswered,
    tc: state.totalCorrect,
    ok: state.solvedTaskIds,
    ts: statsCompact,
    va: state.variantAnswers,
    u: state.updatedAt,
  };
  let encoded = JSON.stringify(payload);
  // Telegram CloudStorage enforces a 4096-byte limit per value
  if (encoded.length > 3950) {
    payload.ok = payload.ok.slice(-100);
    encoded = JSON.stringify(payload);
  }
  if (encoded.length > 3950) {
    delete payload.va;
    encoded = JSON.stringify(payload);
  }
  return encoded;
}

function unpackTrainerFromCloud(
  raw: string,
  validTemplateIds: Set<string>,
): TrainerProgress | null {
  try {
    const p = JSON.parse(raw) as {
      sc?: number;
      st?: number;
      bs?: number;
      ta?: number;
      tc?: number;
      ok?: string[];
      ts?: Record<string, [number, number]>;
      va?: Record<string, Record<string, number>>;
      u?: string;
    };
    if (!p || typeof p !== 'object') return null;
    const nowIso = typeof p.u === 'string' ? p.u : new Date().toISOString();
    const templateStats: Record<string, TemplateTrainerStats> = {};
    if (p.ts && typeof p.ts === 'object') {
      for (const [k, arr] of Object.entries(p.ts)) {
        if (validTemplateIds.has(k) && Array.isArray(arr) && arr.length >= 2) {
          templateStats[k] = {
            attempts: Number(arr[0]) || 0,
            correct: Number(arr[1]) || 0,
            lastAnsweredAt: nowIso,
          };
        }
      }
    }
    return sanitizeTrainerProgress(
      {
        score: p.sc,
        streak: p.st,
        bestStreak: p.bs,
        totalAnswered: p.ta,
        totalCorrect: p.tc,
        solvedTaskIds: p.ok,
        templateStats,
        variantAnswers: p.va,
        updatedAt: nowIso,
      },
      validTemplateIds,
    );
  } catch {
    return null;
  }
}

export function saveTrainerProgress(state: TrainerProgress): void {
  try {
    localStorage.setItem(TRAINER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
  saveCloudItem(CLOUD_TRAINER_KEY, packTrainerForCloud(state));
}

function saveCloudItem(key: string, value: string): void {
  const cloud = getTelegramWebApp()?.CloudStorage;
  if (!cloud || value.length > 4096) return;
  try {
    cloud.setItem(key, value);
  } catch {
    // Ignore Telegram CloudStorage failures outside TMA
  }
}

function readCloudItem(key: string): Promise<string | null> {
  const cloud = getTelegramWebApp()?.CloudStorage;
  if (!cloud) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      cloud.getItem(key, (err, value) => {
        if (err || !value) resolve(null);
        else resolve(value);
      });
    } catch {
      resolve(null);
    }
  });
}

export async function syncFromTelegramCloud(
  validTestIds: Set<string>,
  validTemplateIds: Set<string>,
): Promise<{
  progress: ProgressState | null;
  trainer: TrainerProgress | null;
}> {
  const cloud = getTelegramWebApp()?.CloudStorage;
  if (!cloud) return { progress: null, trainer: null };

  const [rawProg, rawTr] = await Promise.all([
    readCloudItem(CLOUD_PROGRESS_KEY),
    readCloudItem(CLOUD_TRAINER_KEY),
  ]);

  let progress: ProgressState | null = null;
  if (rawProg) {
    try {
      const p = JSON.parse(rawProg) as {
        c?: string[];
        l?: string[];
        u?: string;
      };
      progress = sanitizeProgressState(
        {
          completedTestIds: p.c,
          learnedTemplateIds: p.l,
          updatedAt: p.u,
        },
        validTestIds,
        validTemplateIds,
      );
    } catch {
      progress = null;
    }
  }

  const trainer = rawTr
    ? unpackTrainerFromCloud(rawTr, validTemplateIds)
    : null;

  return { progress, trainer };
}

export async function loadProgressWithAdapter(
  adapter: NmtStorageAdapter,
  validTestIds: Set<string>,
  validTemplateIds: Set<string>,
  prefix = DEFAULT_STORAGE_PREFIX,
): Promise<ProgressState> {
  try {
    const raw = await adapter.getItem(getProgressStorageKey(prefix));
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return sanitizeProgressState(parsed, validTestIds, validTemplateIds);
  } catch {
    return createEmptyProgress();
  }
}

export async function saveProgressWithAdapter(
  adapter: NmtStorageAdapter,
  state: ProgressState,
  prefix = DEFAULT_STORAGE_PREFIX,
): Promise<void> {
  try {
    await adapter.setItem(getProgressStorageKey(prefix), JSON.stringify(state));
  } catch {
    // Ignore host storage write errors
  }
}

export async function loadTrainerProgressWithAdapter(
  adapter: NmtStorageAdapter,
  validTemplateIds: Set<string>,
  prefix = DEFAULT_STORAGE_PREFIX,
): Promise<TrainerProgress> {
  try {
    const raw = await adapter.getItem(getTrainerStorageKey(prefix));
    if (!raw) return createEmptyTrainerProgress();
    const parsed = JSON.parse(raw) as Partial<TrainerProgress>;
    return sanitizeTrainerProgress(parsed, validTemplateIds);
  } catch {
    return createEmptyTrainerProgress();
  }
}

export async function saveTrainerProgressWithAdapter(
  adapter: NmtStorageAdapter,
  state: TrainerProgress,
  prefix = DEFAULT_STORAGE_PREFIX,
): Promise<void> {
  try {
    await adapter.setItem(getTrainerStorageKey(prefix), JSON.stringify(state));
  } catch {
    // Ignore host storage write errors
  }
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
