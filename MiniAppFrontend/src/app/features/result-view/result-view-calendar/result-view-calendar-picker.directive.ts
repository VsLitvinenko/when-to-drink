import { AfterViewInit, Directive, ElementRef, inject, OnDestroy, Output } from '@angular/core';
import { filter, fromEvent, map, merge, pairwise, ReplaySubject, startWith, switchMap, tap } from 'rxjs';
import { ResultViewDirective } from '../result-view.directive';
import { dateOnlyFromParts } from 'src/app/shared/helpers';
import { ResultDate } from '../models';


interface DateSelectedEvent {
  prevBgColor: string;
  prevColor: string;
  buttonEl: HTMLButtonElement;
  voteDate?: ResultDate;
}

@Directive({
  selector: '[appResultViewCalendarPicker]'
})
export class ResultViewCalendarPickerDirective implements AfterViewInit, OnDestroy{

  private readonly data = inject(ResultViewDirective);
  private readonly elRef = inject(ElementRef);
  private get rootEl(): HTMLElement {
    return this.elRef.nativeElement.shadowRoot;
  }

  private readonly rootObs = new MutationObserver(() => {
    const dateButtons = this.rootEl.querySelectorAll('button.calendar-day');
    this.dateButtons$.next(Array.from(dateButtons) as any);
  });

  private readonly dateButtons$ = new ReplaySubject<HTMLButtonElement[]>(1);

  private readonly voteDateSelected$ = this.dateButtons$.pipe(
    switchMap((dateButtons) => {
      const buttonClicks = dateButtons.map((target) => {
        return fromEvent(target, 'click', { capture: true }).pipe(
          tap((event) => event.stopPropagation()),
          map(() => target)
        );
      });
      return merge(...buttonClicks);
    }),
    map((buttonEl) => this.getDateSelectedEvent(buttonEl)),
    map((event) => event.voteDate ? event : undefined),
    startWith(undefined),
    pairwise(),
    tap(([oldEvent, newEvent]) => this.handleButtonStyles(oldEvent, newEvent)),
    map(([, newEvent]) => newEvent?.voteDate)
  );

  @Output() dateSelected = this.voteDateSelected$.pipe(filter(Boolean));

  constructor() { }

  ngAfterViewInit(): void {
    this.rootObs.observe(this.rootEl, { childList: true, subtree: true });
  }

  ngOnDestroy(): void {
    this.dateButtons$.complete();
    this.rootObs.disconnect();
  }

  private getDateSelectedEvent(buttonEl: HTMLButtonElement): DateSelectedEvent {
    const day = Number(buttonEl.getAttribute('data-day'));
    const month = Number(buttonEl.getAttribute('data-month'));
    const year = Number(buttonEl.getAttribute('data-year'));
    const date = dateOnlyFromParts(year, month, day);
    return {
      prevBgColor: buttonEl.style.backgroundColor,
      prevColor: buttonEl.style.color,
      voteDate: this.data.getVoteDate(date),
      buttonEl,
    };
  }

  private handleButtonStyles(oldEvent?: DateSelectedEvent, newEvent?: DateSelectedEvent): void {
    if (oldEvent?.buttonEl === newEvent?.buttonEl) {
      // same button, keep styles
      return;
    }

    if (oldEvent) {
      // return prev style if needed
      const el = oldEvent.buttonEl;
      el.style.backgroundColor = `${oldEvent.prevBgColor} !important`;
      el.style.color = `${oldEvent.prevColor} !important`;
    }
    if (newEvent) {
      // update new button style
      const el = newEvent.buttonEl;
      el.style.backgroundColor = `${el.style.color} !important`;
      el.style.color = 'var(--ion-color-contrast) !important';
    }
  }
}
