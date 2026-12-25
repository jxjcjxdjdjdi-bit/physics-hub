import type { ProgressState, TrainerProgress } from '../types/physics';

export type NmtPhysicsTab =
  | 'overview'
  | 'trainer'
  | 'tracker'
  | 'templates'
  | 'program'
  | 'trends';

/**
 * Універсальний адаптер сховища для інтеграції у зовнішній «НМТ Хаб».
 * Підтримує як синхронне (localStorage / in-memory), так і асинхронне
 * (IndexedDB, REST API, Firebase, Supabase) сховище.
 */
export interface NmtStorageAdapter {
  getItem: (key: string) => string | null | Promise<string | null>;
  setItem: (key: string, value: string) => void | Promise<void>;
  removeItem?: (key: string) => void | Promise<void>;
}

/**
 * Знімок стану модуля, який передається у зовнішній хаб через `onStateChange`.
 */
export interface NmtPhysicsSnapshot {
  progress: ProgressState;
  trainer: TrainerProgress;
  activeTab: NmtPhysicsTab;
  summary: {
    completedTestsCount: number;
    totalTestsCount: number;
    learnedTemplatesCount: number;
    totalTemplatesCount: number;
    trainerScore: number;
    trainerAccuracyPct: number;
    trainerAnsweredCount: number;
  };
}

/**
 * Пропси вбудовуваного модуля `<NmtPhysicsModule />`.
 */
export interface NmtPhysicsModuleProps {
  /** Якщо true — ховає зовнішній shell (100vh фон) і додає кнопку повернення в хаб */
  embedded?: boolean;
  /** Зовнішнє сховище хост-додатку (якщо задано — замінює localStorage і Telegram Cloud) */
  storage?: NmtStorageAdapter;
  /** Префікс ключів сховища для ізоляції даних у спільному storage (за замовч. `nmt_physics_`) */
  storageKeyPrefix?: string;
  /** Початкова вкладка (за замовч. `overview`) */
  initialTab?: NmtPhysicsTab;
  /** Базовий URL до папки зі схемами та графіками (за замовч. `/`) */
  diagramsBasePath?: string;
  /** Колбек для повернення на головну сторінку хабу (видимий у embedded-режимі) */
  onNavigateHome?: () => void;
  /** Колбек для синхронізації прогресу з дашбордом зовнішнього хабу */
  onStateChange?: (snapshot: NmtPhysicsSnapshot) => void;
  /** Приховати кнопку експорту автономного index.html (корисно в режимі хабу) */
  hideStandaloneExport?: boolean;
  /** Додатковий CSS-клас кореневого контейнера */
  className?: string;
}

/**
 * Створює простий адаптер поверх `window.localStorage` з опціональним префіксом.
 */
export function createLocalStorageAdapter(prefix = ''): NmtStorageAdapter {
  return {
    getItem(key) {
      if (typeof window === 'undefined') return null;
      try {
        return window.localStorage.getItem(`${prefix}${key}`);
      } catch {
        return null;
      }
    },
    setItem(key, value) {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(`${prefix}${key}`, value);
      } catch {
        // Ignore quota errors
      }
    },
    removeItem(key) {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.removeItem(`${prefix}${key}`);
      } catch {
        // Ignore storage errors
      }
    },
  };
}

/**
 * Безпечно формує URL для SVG-діаграми з урахуванням `diagramsBasePath`
 * (наприклад, `/nmt-hub/physics/` або `/`).
 */
export function resolveDiagramUrl(
  src: string,
  diagramsBasePath = '/',
): string {
  const trimmed = src.trim();
  if (!trimmed) return '';
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
  const cleanRel = trimmed.replace(/^\/+/, '');
  const base = diagramsBasePath.trim() || '/';
  if (base === '/') return `/${cleanRel}`;
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${cleanRel}`;
}
