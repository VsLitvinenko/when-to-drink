import { Pipe, PipeTransform } from '@angular/core';

export type SortDirection = 'asc' | 'desc';

@Pipe({
  name: 'sortBy',
  standalone: true,
})
export class SortByPipe implements PipeTransform {

  transform<T>(value: readonly T[] | null | undefined, key?: keyof T | string, direction: SortDirection = 'asc'): T[] {
    const items = value ? [...value] : [];

    if (key == null || items.length < 2) {
      return items;
    }

    const sign = direction === 'desc' ? -1 : 1;

    return items.sort((a, b) => {
      const left = getValue(a, key);
      const right = getValue(b, key);
      const leftEmpty = isEmpty(left);
      const rightEmpty = isEmpty(right);

      if (leftEmpty || rightEmpty) {
        if (leftEmpty && rightEmpty) {
          return 0;
        }

        return leftEmpty ? 1 : -1;
      }

      return (sign * compare(left, right)) || 0;
    });
  }
}

function getValue(item: unknown, key: PropertyKey): unknown {
  if (item === null || item === undefined || typeof item !== 'object') {
    return item;
  }

  return (item as Record<string, unknown>)[String(key)];
}

function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === '';
}

function compare(left: unknown, right: unknown): number {
  if (typeof left === 'string' && typeof right === 'string') {
    return left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' });
  }

  if (typeof left === 'number' && typeof right === 'number') {
    return left - right;
  }

  if (left instanceof Date && right instanceof Date) {
    return left.getTime() - right.getTime();
  }

  if (typeof left === 'boolean' && typeof right === 'boolean') {
    return Number(left) - Number(right);
  }

  return 0;
}
