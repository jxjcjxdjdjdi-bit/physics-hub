import type { ProgressState } from '../types/physics';

const STORAGE_KEY = 'nmt_physics_templates_progress_v1';

export function createEmptyProgress(): ProgressState {
  return {
    version: 1,
    completedTestIds: [],
    learnedTemplateIds: [],
    updatedAt: new Date().toISOString(),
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
    const completedTestIds = Array.isArray(parsed.completedTestIds)
      ? Array.from(
          new Set(
            parsed.completedTestIds.filter(
              (id): id is string => typeof id === 'string' && validTestIds.has(id),
            ),
          ),
        )
      : [];
    const learnedTemplateIds = Array.isArray(parsed.learnedTemplateIds)
      ? Array.from(
          new Set(
            parsed.learnedTemplateIds.filter(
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
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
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
