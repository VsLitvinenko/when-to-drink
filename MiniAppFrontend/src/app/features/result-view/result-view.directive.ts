import { computed, Directive, inject, input, output } from '@angular/core';
import { VoteType } from '../vote-calendar/models';
import { format, isSameDay, startOfDay } from 'date-fns';
import { ResultDate } from './models';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { finalize, shareReplay, startWith, Subject, switchMap, tap } from 'rxjs';
import { ResultViewRequestService } from './result-view-request.service';
import { FeatureLoadDirective } from 'src/app/shared/directives';
import { ToastService } from 'src/app/core/services';
import { LocalizeService } from 'src/app/shared/localize';
import { ResultViewLocalize } from './result-view.localize';


const today = startOfDay(new Date());

@Directive({
  selector: '[appResultView]',
  exportAs: 'appResultView',
})
export class ResultViewDirective {
  public readonly eventId = input.required<string>();
  // filters
  public readonly min = input.required<number>();
  public readonly onlyReady = input.required<boolean>();
  public readonly onlyWithMe = input.required<boolean>();
  public readonly trimPast = input.required<boolean>();

  private readonly toast = inject(ToastService);
  private readonly localize = inject(LocalizeService);

  private readonly request = inject(ResultViewRequestService);
  private readonly featureLoad = inject(FeatureLoadDirective, { optional: true });

  private readonly refresh$ = new Subject<boolean>();
  private readonly eventId$ = toObservable(this.eventId);

  private readonly info$ = this.refresh$.pipe(
    startWith(true),
    switchMap(() => this.eventId$),
    tap(() => this.featureLoad?.incrLoading()),
    switchMap((eventId) =>
      this.request.getEventResults(eventId)
        .pipe(finalize(() => this.featureLoad?.decrLoading()))
    ),
    shareReplay(1)
  );

  public readonly info = toSignal(this.info$);

  private readonly dates = computed(() => {
    const dates = this.info()?.dates ?? [];
    // voteTypes based on min filter
    return this.calculateVoteTypes(dates, this.min())
  });

  public readonly filteredDates = computed(() => {
    // voteTypes based on min filter
    return this.dates().filter((d) =>
      d.users.length >= this.min() &&
      (!this.onlyReady() || d.voteType === VoteType.Ready) &&
      (!this.trimPast() || d.date >= today) &&
      (!this.onlyWithMe() || d.isWithMe)
    );
  });


  private readonly filteredDatesMap = computed(() => {
    const filteredDates = this.filteredDates();
    return new Map(filteredDates.map((i) => [this.formatVoteDate(i.date), i]));
  });

  public readonly showModal = output<ResultDate>();

  constructor() { }

  public refresh(): void {
    this.refresh$.next(true);
  }

  public formatVoteDate(date: Date) {
    return format(date, 'yyyy-MM-dd');
  }

  public getVoteDate(date: Date): ResultDate | undefined {
    const formatted = this.formatVoteDate(date);
    return this.filteredDatesMap().get(formatted);
  }

  public showResultDate(date: Date): void {
    const resDate = this.dates().find((d) => isSameDay(d.date, date));
    if (resDate) {
      this.showModal.emit(resDate);
    } else {
      const message = this.localize.localizeSync(ResultViewLocalize.ResultDateBecameEmpty);
      this.toast.warning(message, 'sad-outline');
    }
  }

  private calculateVoteTypes(dates: ResultDate[], min: number): ResultDate[] {
    return dates.map((d) => {
      let voteType: VoteType;
      if (d.countReady >= min) {
        voteType = VoteType.Ready;
      } else if ((d.countReady + d.countTime) >= min) {
        voteType = VoteType.Time;
      } else {
        voteType = VoteType.Maybe;
      }

      return { ...d, voteType };
    });
  }
}
