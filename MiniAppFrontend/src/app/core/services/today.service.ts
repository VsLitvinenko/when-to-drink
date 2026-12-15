import { Injectable, signal } from '@angular/core';
import { DateOnly, todayDateOnly } from 'src/app/shared/helpers';

/**
 * Реактивная «сегодняшняя» дата (локальная), обновляется в ближайшую полночь.
 */
@Injectable({
  providedIn: 'root'
})
export class TodayService {
  private readonly _today = signal<DateOnly>(todayDateOnly());
  public readonly today = this._today.asReadonly();

  constructor() {
    this.scheduleNextMidnight();
  }

  private scheduleNextMidnight(): void {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1, 0);
    const delay = Math.max(next.getTime() - now.getTime(), 0);
    setTimeout(() => {
      this._today.set(todayDateOnly());
      this.scheduleNextMidnight();
    }, delay);
  }
}
