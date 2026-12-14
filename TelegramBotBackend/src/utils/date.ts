/**
 * Единый модуль работы с датами/временем на бэкенде.
 *
 * Три сущности и их строковые представления:
 * - `DateOnly`  — календарная дата без времени и зоны, строго `YYYY-MM-DD`;
 * - `Instant`   — момент времени, строго ISO 8601 с `Z` (UTC);
 * - `WallTime`  — «настенное» время суток без зоны, строго `HH:mm`.
 *
 * Правила:
 * - date-only значения хранятся в Mongo как `Date` в UTC-полночь (`00:00:00.000Z`);
 * - wall-time голосов хранится как `Date`, привязанный к UTC-дате дня голоса
 *   (см. `parseWallTime`), поэтому читается обратно без зависимости от зоны процесса;
 * - date-only НИКОГДА не форматируется через `date-fns.format()` — только `toDateOnly`.
 */

export type DateOnly = string; // 'YYYY-MM-DD'
export type Instant = string; // ISO 8601 c 'Z'
export type WallTime = string; // 'HH:mm'

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
const WALL_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Дата-онли строка `YYYY-MM-DD` с проверкой календарной корректности (без переполнений). */
export function isDateOnly(value: unknown): value is DateOnly {
  if (typeof value !== 'string' || !DATE_ONLY_RE.test(value)) {
    return false;
  }
  const date = parseDateOnly(value);
  return !Number.isNaN(date.getTime()) && toDateOnly(date) === value;
}

/** Wall-time строка `HH:mm`. */
export function isWallTime(value: unknown): value is WallTime {
  return typeof value === 'string' && WALL_TIME_RE.test(value);
}

/** `Date` (в т.ч. UTC-полночь) → `DateOnly` без участия зоны процесса. */
export function toDateOnly(date: Date): DateOnly {
  return date.toISOString().slice(0, 10);
}

/** `DateOnly` → `Date` в UTC-полночь (как Mongoose хранит date-only). */
export function parseDateOnly(value: DateOnly): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

/** Начало суток в UTC для произвольного момента. */
export function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** `DateOnly` → строка `dd.MM.yyyy` (для читаемых сообщений, без зоны). */
export function formatRuDateOnly(value: DateOnly): string {
  const [year, month, day] = value.split('-');
  return `${day}.${month}.${year}`;
}

/**
 * `Date` → `WallTime` `HH:mm`. Читает UTC-компоненты, т.к. wall-time хранится
 * привязанным к UTC-дате (см. `parseWallTime`). Не зависит от зоны процесса.
 */
export function toWallTime(date: Date): WallTime {
  return date.toISOString().slice(11, 16);
}

/**
 * Склеивает `DateOnly` + `WallTime` в `Date`, привязанный к UTC-дате дня.
 * Обратная операция к `toWallTime`, не зависит от зоны процесса.
 */
export function parseWallTime(dateOnly: DateOnly, wallTime: WallTime): Date {
  return new Date(`${dateOnly}T${wallTime}:00.000Z`);
}
