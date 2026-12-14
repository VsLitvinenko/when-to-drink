import { inject, Pipe, PipeTransform } from '@angular/core';
import { formatDate } from '@angular/common';
import { LocalizeService } from '../localize';
import { DateOnly, parseDateOnly } from '../helpers/date-only';

/**
 * Форматирует `DateOnly` (строку `YYYY-MM-DD`) для отображения.
 *
 * В отличие от стандартного `| date`, который получил бы UTC-полночь и мог
 * показать предыдущий день в зонах западнее UTC, этот пайп сначала превращает
 * строку в локальную полночь. Дальше используется тот же движок (`formatDate`),
 * что и у `DatePipe`, поэтому поведение форматов/локализации идентично.
 */
@Pipe({
  name: 'dateOnly',
  standalone: true,
})
export class DateOnlyPipe implements PipeTransform {
  private readonly loc = inject(LocalizeService);

  transform(value: DateOnly | null | undefined, format = 'dd.MM.yyyy', locale?: string): string {
    if (!value) {
      return '';
    }
    const loc = locale ?? this.defaultLocale();
    return formatDate(parseDateOnly(value), format, loc);
  }

  private defaultLocale(): string {
    const local = this.loc.localizationSignal();
    return `${local.toLowerCase()}-${local.toUpperCase()}`;
  }
}
