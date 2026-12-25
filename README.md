# НМТ Фізика · Шаблони 2007–2026 (Модуль для «НМТ Хаб»)

Інтерактивний тренажер і аналізатор шаблонів НМТ/ЗНО з фізики (45 тестів, 99 унікальних шаблонів, 88 алгебраїчних містків, 134 задачі включно з 10 візуальними задачами з графіками та схемами).

Працює у двох режимах:
1. **Автономно** — окремий застосунок (або експорт в один файл `index.html`) зі збереженням у `localStorage` / Telegram CloudStorage.
2. **Як модуль (Embedded Mode)** — вбудовується у ваш більший проєкт **«НМТ Хаб»** через `<NmtPhysicsModule />` і підключається до сховища хабу через адаптер `NmtStorageAdapter`.

---

## 1. Структура файлів

- `src/NmtPhysicsModule.tsx` — головний вбудовуваний компонент модуля.
- `src/index.ts` — публічні експорти (компонент, типи, адаптер, утиліти).
- `src/lib/embed.ts` — інтерфейси `NmtStorageAdapter`, `NmtPhysicsModuleProps`, `NmtPhysicsSnapshot`, `createLocalStorageAdapter`, `resolveDiagramUrl`.
- `src/data/database.json` — тести, програма, 99 шаблонів, формули з LaTeX.
- `src/data/processNotes.ts` — пояснення фізичної суті для всіх 99 шаблонів.
- `src/data/tasks/*.json` — шардовані задачі (включно з `diagrams.json` для задач із малюнками).
- `public/diagrams/*-{raw,annotated}.svg` — парні SVG-схеми:
  - `*-raw.svg` — **чистий** рисунок умови (без підказок, як у зошиті НМТ);
  - `*-annotated.svg` — рисунок **із домальовками** (осі, вектори, площі, виноски розбору).

---

## 2. Швидке підключення в «НМТ Хаб»

### Крок 1. Скопіюйте файли
1. Скопіюйте папку `src/` (окрім `src/main.tsx` і `src/App.tsx`) у ваш хаб, наприклад у:
   ```
   src/modules/nmt-physics/
   ```
2. Скопіюйте папку з графіками та схемами:
   ```
   public/diagrams/  →  <ваш_хаб>/public/diagrams/
   ```
   *(або в підпапку, напр. `public/physics/diagrams/`, і передайте `diagramsBasePath="/physics/"`).*

### Крок 2. Встановіть залежності (якщо їх ще немає в хабі)
```bash
npm install katex lucide-react
npm install -D @types/katex
```

### Крок 3. Підключіть стилі KaTeX та Tailwind
У вашому головному `src/index.css` (або поруч із глобальними стилями хабу) додайте імпорт KaTeX та правила вирівнювання формул у рядку тексту (взяти з `src/index.css`):
```css
@import "katex/dist/katex.min.css";
```

---

## 3. Приклад вбудовування

### Варіант А: Підключення до спільного `localStorage` хабу з префіксом
```tsx
import {
  NmtPhysicsModule,
  createLocalStorageAdapter,
} from './modules/nmt-physics';

const hubStorage = createLocalStorageAdapter('nmthub_');

export function PhysicsPage() {
  return (
    <NmtPhysicsModule
      embedded
      storage={hubStorage}
      storageKeyPrefix="physics_"
      initialTab="trainer"
      diagramsBasePath="/"
      onNavigateHome={() => window.history.back()}
      onStateChange={(snapshot) => {
        console.log('Оновлений прогрес фізики:', snapshot.summary);
      }}
    />
  );
}
```

### Варіант Б: Підключення до асинхронного сховища хабу (REST API / Firebase / Supabase / IndexedDB)
Адаптер `NmtStorageAdapter` підтримує **асинхронні `Promise`-методи**. Модуль автоматично чекає завершення початкового завантаження (`hydrated`) і не перезаписує ваші дані до того, як прийде відповідь зі сховища.

```tsx
import {
  NmtPhysicsModule,
  type NmtStorageAdapter,
} from './modules/nmt-physics';

const apiStorage: NmtStorageAdapter = {
  async getItem(key) {
    const res = await fetch(`/api/user-storage/${encodeURIComponent(key)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.value ?? null;
  },
  async setItem(key, value) {
    await fetch(`/api/user-storage/${encodeURIComponent(key)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value }),
    });
  },
  async removeItem(key) {
    await fetch(`/api/user-storage/${encodeURIComponent(key)}`, {
      method: 'DELETE',
    });
  },
};

export function PhysicsPage() {
  return (
    <NmtPhysicsModule
      embedded
      storage={apiStorage}
      storageKeyPrefix="nmt_phy_"
      onNavigateHome={() => navigate('/hub')}
      onStateChange={(snapshot) => {
        // Можна зберегти короткий KPI у дашборд хабу:
        // snapshot.summary.completedTestsCount / totalTestsCount
        // snapshot.summary.trainerScore / trainerAccuracyPct
      }}
    />
  );
}
```

---

## 4. Довідник пропсів `<NmtPhysicsModule />`

| Проп | Тип | За замовчуванням | Опис |
|------|-----|------------------|------|
| `embedded` | `boolean` | `false` | Вмикає компактний режим усередині контейнера хабу (без `min-h-screen` та кнопки експорту `index.html`). |
| `storage` | `NmtStorageAdapter` | `undefined` | Зовнішнє синхронне або асинхронне сховище. Якщо задано — повністю замінює локальний `localStorage` і Telegram Cloud. |
| `storageKeyPrefix` | `string` | `'nmt_physics_'` | Префікс ключів (`<prefix>templates_progress_v1`, `<prefix>trainer_progress_v1`). |
| `initialTab` | `'overview' \| 'trainer' \| 'tracker' \| 'templates' \| 'program' \| 'trends'` | `'overview'` | Стартова вкладка при відкритті модуля. |
| `diagramsBasePath` | `string` | `'/'` | Базовий URL для завантаження `diagrams/*.svg` (наприклад `'/courses/physics/'`). |
| `onNavigateHome` | `() => void` | `undefined` | Показує кнопку «← Хаб» у шапці модуля для повернення в головне меню. |
| `onStateChange` | `(snapshot) => void` | `undefined` | Викликається після змін прогресу з повним станом і коротким `summary` для дашборду хабу. |
| `hideStandaloneExport` | `boolean` | `false` | Приховує кнопку «Експорт index.html» навіть поза `embedded`-режимом. |
| `className` | `string` | `''` | Додаткові CSS-класи для кореневого контейнера. |

---

## 5. Візуальні задачі (подвійні SVG)

Кожна графічна задача в `src/data/tasks/diagrams.json` містить два поля:
- `img`: чистий малюнок умови (`diagrams/<id>-raw.svg`) — показується під час розв’язання.
- `imgExp`: малюнок із домальовками (`diagrams/<id>-annotated.svg`) — відкривається після відповіді в блоці розбору з перемикачем **«Чистий» / «З домальовками»**.

Щоб додати нову задачу з малюнком, покладіть два SVG у `public/diagrams/` і додайте запис із полями `img` та `imgExp` у `src/data/tasks/diagrams.json`.

---

## 6. Перевірка після інтеграції

```bash
# Юніт-тести аналітики, тренажера, LaTeX, SVG-діаграм та адаптера сховища
npx tsx --test src/lib/analytics.test.ts src/lib/trainer.test.ts

# Збірка та перевірка типів
npm run lint
npm run build
```
