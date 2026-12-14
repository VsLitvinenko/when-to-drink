import { Injectable } from '@angular/core';
import { getIsoDay } from 'src/app/shared/helpers';

@Injectable({
  providedIn: 'root'
})
export class SmallToolsService {

  public readonly isTouchDevice: boolean =
    matchMedia('(pointer: coarse)').matches ||
    ('ontouchstart' in window) ||
    (navigator.maxTouchPoints > 0);


  private readonly daysOfWeekWithoutOrder: Date[] = (() => {
    const now = new Date();
    // понедельник текущей недели (ISO: понедельник = 1)
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (getIsoDay(now) - 1));

    return Array.from({ length: 7 }, (_, i) =>
      new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
    );
  })();

  public readonly daysOfWeek = this.daysOfWeekWithoutOrder;
}
