import type { TrainerTask } from '../types/physics';

type JsonShardModule = { default?: TrainerTask[] } | TrainerTask[];

function extractTasks(mod: JsonShardModule): TrainerTask[] {
  if (Array.isArray(mod)) return mod;
  if (mod && Array.isArray(mod.default)) return mod.default;
  return [];
}

function loadFromNodeFsFallback(): Record<string, JsonShardModule> {
  try {
    const proc = globalThis.process as
      | (NodeJS.Process & {
          getBuiltinModule?: <T = unknown>(id: string) => T | undefined;
        })
      | undefined;
    if (!proc || typeof proc.getBuiltinModule !== 'function') return {};
    const fs = proc.getBuiltinModule<typeof import('node:fs')>('node:fs');
    const path = proc.getBuiltinModule<typeof import('node:path')>('node:path');
    if (!fs || !path) return {};

    const tasksDir = path.resolve(proc.cwd(), 'src/data/tasks');
    if (!fs.existsSync(tasksDir)) return {};
    const files = fs
      .readdirSync(tasksDir)
      .filter((f) => f.endsWith('.json'))
      .sort();

    const out: Record<string, JsonShardModule> = {};
    for (const file of files) {
      const raw = fs.readFileSync(path.join(tasksDir, file), 'utf8');
      out[file] = JSON.parse(raw) as TrainerTask[];
    }
    return out;
  } catch {
    return {};
  }
}

export function loadShardedTasks(): TrainerTask[] {
  let modules: Record<string, JsonShardModule> = {};
  try {
    modules = import.meta.glob('../data/tasks/*.json', {
      eager: true,
    }) as Record<string, JsonShardModule>;
  } catch {
    modules = loadFromNodeFsFallback();
  }

  if (!modules || Object.keys(modules).length === 0) {
    modules = loadFromNodeFsFallback();
  }

  const tasks: TrainerTask[] = [];
  const sortedKeys = Object.keys(modules).sort();
  for (const key of sortedKeys) {
    tasks.push(...extractTasks(modules[key]));
  }
  return tasks;
}

export const ALL_TRAINER_TASKS: TrainerTask[] = loadShardedTasks();
