/**
 * Единый модуль работы с датами/временем на фронтенде.
 *
 * - `DateOnly`  — календарная дата без времени и зоны, строго `YYYY-MM-DD`;
 * - `WallTime`  — «настенное» время суток без зоны, строго `HH:mm`;
 * - `Instant`   — момент времени, ISO 8601 с `Z` (UTC).
 *
 * Правило: date-only НИКОГДА не парсится через `new Date('YYYY-MM-DD')` (это UTC-полночь)
 * и не форматируется по месту — только `parseDateOnly` / `formatDateOnly`.
 */

export type DateOnly = string; // 'YYYY-MM-DD'
export type WallTime = string; // 'HH:mm'
export type Instant = string; // ISO 8601 c 'Z'

const pad = (value: number): string => String(value).padStart(2, '0');

/** Парсит `DateOnly` в локальную полночь (а не UTC-полночь). */
export function parseDateOnly(value: DateOnly): Date {
  const iso = value.slice(0, 10);
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Форматирует локальную дату в `DateOnly`. */
export function formatDateOnly(date: Date): DateOnly {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Текущая локальная дата в формате `DateOnly`. */
export function todayDateOnly(): DateOnly {
  return formatDateOnly(new Date());
}

/** Собирает `DateOnly` из числовых частей (month — 1-based). */
export function dateOnlyFromParts(year: number, month: number, day: number): DateOnly {
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Ключ месяца (`YYYY-MM-01`) для группировки date-only значений. */
export function dateOnlyMonthKey(value: DateOnly): DateOnly {
  return `${value.slice(0, 7)}-01`;
}

/** `DateOnly` → `dd.MM.yyyy` (для строк без локализации). */
export function formatDateOnlyRu(value: DateOnly): string {
  const [year, month, day] = value.split('-');
  return `${day}.${month}.${year}`;
}

/** Локальное время `Date` → `WallTime` `HH:mm`. */
export function formatWallTime(date: Date): WallTime {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Номер дня недели по ISO: понедельник = 1, воскресенье = 7. */
export function getIsoDay(date: Date): number {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

/** Добавляет месяцы к дате, ограничивая день последним днём целевого месяца. */
export function addMonths(date: Date, months: number): Date {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), lastDay));
  return target;
}
