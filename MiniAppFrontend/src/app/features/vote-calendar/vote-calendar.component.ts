import { ChangeDetectionStrategy, Component, computed, inject, input, Output, output, signal, viewChild } from '@angular/core';
import { PreventContextDirective, VoteDataDirective, VoteHandleClickDirective, VoteHandlePopoverDirective } from './directives';
import { distinctUntilChanged, finalize, map, merge, Observable, shareReplay, startWith, Subject, switchMap, tap, withLatestFrom } from 'rxjs';
import { IonDatetime, IonChip, IonPopover, IonModal } from '@ionic/angular';
import { TimeModalDataAction, VoteDate, VoteType } from './models';
import { SmallToolsService, ToastService } from 'src/app/core/services';
import { LocalizeService } from 'src/app/shared/localize';
import { VoteCalendarLocalize } from './vote-calendar.localize';
import { VoteCalendarRequestService } from './vote-calendar-request.service';
import { form, FormField, validateTree } from '@angular/forms/signals';
import { FeatureLoadDirective } from 'src/app/shared/directives';
import { toObservable } from '@angular/core/rxjs-interop';
import { SharedFeatureModule } from 'src/app/shared';
import { format, getISODay } from 'date-fns';
import { parseDateOnly } from 'src/app/shared/helpers';
import { isEqual } from 'lodash';


const timeFormat = 'HH:mm';
interface VoteUpdatedEvent {
  refreshUsers: boolean;
}

@Component({
  selector: 'app-vote-calendar',
  templateUrl: './vote-calendar.component.html',
  styleUrls: ['./vote-calendar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SharedFeatureModule,
    IonDatetime,
    IonChip,
    IonPopover,
    IonModal,
    FormField,
    VoteDataDirective,
    VoteHandleClickDirective,
    VoteHandlePopoverDirective,
    PreventContextDirective,
  ],
})
export class VoteCalendarComponent {
  private readonly appVoteData = viewChild(VoteDataDirective);
  private readonly voteDatesFromCalendar = computed(() => this.appVoteData()?.voteDatesSignal());

  public readonly eventId = input.required<string>();
  public readonly minDate = input();
  public readonly maxDate = input();
  public readonly disabled = input<boolean>(false);
  public readonly daysOfWeek = input<number[]>();
  public readonly voteUpdated = output<VoteUpdatedEvent>();

  public readonly isDateEnabled = computed(() => {
    const daysOfWeekSet = new Set(this.daysOfWeek());
    return (dateString: string) => {
      if (daysOfWeekSet.size === 0) {
        return true;
      }
      // dateString приходит из ion-datetime как ISO (YYYY-MM-DD); парсим как локальную дату
      const date = parseDateOnly(dateString);
      return daysOfWeekSet.has(getISODay(date));
    };
  });

  // update vote dates event
  public readonly resetDates$ = new Subject<boolean>();
  public readonly clearDates$ = new Subject<boolean>();
  public readonly saveDates$ = new Subject<boolean>();

  private readonly request = inject(VoteCalendarRequestService);
  private readonly refresh$ = new Subject<void>();
  private readonly featureLoad = inject(FeatureLoadDirective, { optional: true });

  // get init data
  private readonly loadedEventVote$ = toObservable(this.eventId).pipe(
    switchMap((eventId) =>
      this.refresh$.pipe(
        startWith(void 0),
        tap(() => this.featureLoad?.incrLoading()),
        switchMap(() =>
          this.request.getEventVote(eventId)
            .pipe(finalize(() => this.featureLoad?.decrLoading()))
        )
      )
    ),
    shareReplay(1)
  );

  // update data
  private readonly updatedEventVote$ = this.saveDates$.pipe(
    map(() => this.voteDatesFromCalendar() ?? []),
    tap(() => this.featureLoad?.incrLoading()),
    switchMap((dates) =>
      this.request.updateEventVote(this.eventId(), dates)
        .pipe(finalize(() => this.featureLoad?.decrLoading()))
    ),
    tap((res) => {
      const refreshUsers = !res.alreadyVoted || res.dates.length === 0;
      this.voteUpdated.emit({ refreshUsers });
    }),
    tap(() => {
      const message = this.loc.localizeSync(VoteCalendarLocalize.HasBeenSaved);
      this.toast.info(message, 'cloud-done-outline');
    }),
    shareReplay(1)
  );

  // sync with latest sever data
  private readonly stagedVoteDates$ = merge(this.loadedEventVote$, this.updatedEventVote$).pipe(
    map((eventVote) => eventVote.dates),
    shareReplay(1)
  );

  // main data obs
  public readonly voteDates$: Observable<VoteDate[]> = merge(
    this.clearDates$.pipe(map(() => [])),
    this.resetDates$.pipe(
      startWith(true),
      switchMap(() => this.stagedVoteDates$),
      map((dates) => dates.slice())
    ),
  );

  protected readonly timeFormModel = signal({
    start: format(new Date(), timeFormat),
    end: format(new Date(), timeFormat)
  });

  protected readonly timeForm = form(this.timeFormModel, (path) => {
    validateTree(path, (ctx) => {
      const start = ctx.valueOf(path.start);
      const end = ctx.valueOf(path.end);
      return start >= end ? { kind: 'datesStartAfterEnd' } : null;
    });
  })

  protected lastAppliedStartTime = this.timeFormModel().start;
  protected lastAppliedEndTime = this.timeFormModel().end;

  public focusedDate?: VoteDate = undefined;
  public timeModalAction = signal<TimeModalDataAction | undefined>(undefined);
  public timeModalCancel = signal<TimeModalDataAction | undefined>(undefined);

  private readonly toast = inject(ToastService);
  private readonly tools = inject(SmallToolsService);
  public readonly isTouchDevice = this.tools.isTouchDevice;

  public readonly VoteType = VoteType;
  public defaultVoteType: VoteType = VoteType.Ready;

  private readonly loc = inject(LocalizeService);
  public readonly localizeFormat$ = this.loc.localizationWithFormat$;
  public readonly VoteCalendarLocalize = VoteCalendarLocalize;

  @Output() noUnsavedChanges = toObservable(this.voteDatesFromCalendar).pipe(
    withLatestFrom(this.stagedVoteDates$),
    map(([current, staged]) => isEqual(current, staged)),
    distinctUntilChanged(),
    shareReplay(1)
  );

  constructor() { }

  public refresh(): void {
    this.refresh$.next(void 0);
  }

  public updateFocusedDate(voteDate?: VoteDate): void {
    this.focusedDate = voteDate;

    const start = voteDate?.start ?? this.lastAppliedStartTime;
    const end = voteDate?.end ?? this.lastAppliedEndTime;

    this.timeFormModel.set({ start, end });
  }

  public onTimeSelected(timeModal: IonModal): void {
    this.lastAppliedStartTime = this.timeFormModel().start;
    this.lastAppliedEndTime = this.timeFormModel().end;

    const action = this.timeModalAction();
    if (action) {
      action({ time: true, ...this.timeFormModel() });
      this.timeModalAction.set(undefined);
      this.timeModalCancel.set(undefined);
    }
    timeModal.dismiss();
  }

}
