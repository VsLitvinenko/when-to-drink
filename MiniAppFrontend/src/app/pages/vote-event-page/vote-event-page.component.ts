import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { IonSegment, IonSegmentButton, IonSegmentContent, IonSegmentView, ViewDidLeave, ViewWillEnter, IonButton } from '@ionic/angular';
import { ResultViewPickerContainerComponent, ResultViewPickerControlComponent, ViewPick } from '../../features/result-view-picker';
import { ResultDateInfoModalComponent, ResultViewCalendarComponent, ResultViewDirective, ResultViewListComponent } from 'src/app/features/result-view';
import { ScrollTopButtonComponent, NotificationsPromptComponent } from 'src/app/shared/components';
import { EventJoinToastService, EventResultDateToastService } from './services';
import { EventMainInfoComponent } from 'src/app/features/event-main-info';
import { ResultFiltersComponent } from 'src/app/features/result-filters';
import { VoteCalendarComponent } from 'src/app/features/vote-calendar';
import { VotePageLocalize } from './vote-event-page.localize';
import { FeatureLoadDirective } from 'src/app/shared/directives';
import { TelegramService, TodayService } from 'src/app/core/services';
import { ConfirmService } from 'src/app/core/confirm';
import { LocalizeService } from 'src/app/shared/localize';
import { DateOnly } from 'src/app/shared/helpers';
import { PageCommonModule } from 'src/app/shared';
import { Observable, of } from 'rxjs';


@Component({
  selector: 'app-vote-event-page',
  templateUrl: './vote-event-page.component.html',
  styleUrls: ['./vote-event-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageCommonModule,
    VoteCalendarComponent,
    EventMainInfoComponent,
    ResultFiltersComponent,
    ResultViewPickerControlComponent,
    ResultViewPickerContainerComponent,
    ResultViewListComponent,
    ResultViewCalendarComponent,
    ResultDateInfoModalComponent,
    NotificationsPromptComponent,
    ScrollTopButtonComponent,
    ResultViewDirective,
    IonSegment,
    IonSegmentButton,
    IonSegmentContent,
    IonSegmentView,
    FeatureLoadDirective,
    IonButton,
],
  host: {
    class: 'app-page-inner',
  },
})
export class VoteEventPageComponent  implements ViewWillEnter, ViewDidLeave {
  public readonly eventId = input.required<string>();

  private readonly mainInfoComponent = viewChild.required(EventMainInfoComponent);
  private readonly voteCalendarComponent = viewChild(VoteCalendarComponent);
  private readonly resultDirective = viewChild(ResultViewDirective);

  protected readonly tabValue = signal('vote');
  private alreadyInit = false;
  private preventLeave = false;

  private readonly tg = inject(TelegramService);
  private readonly confirm = inject(ConfirmService);
  private readonly local = inject(LocalizeService);
  private readonly joinToast = inject(EventJoinToastService);
  private readonly resultDateToast = inject(EventResultDateToastService);

  public readonly ViewPick = ViewPick;
  public readonly VotePageLocalize = VotePageLocalize;
  private readonly today = inject(TodayService).today;

  protected readonly hasEventEnded = computed(() => {
    const ends = this.mainInfoComponent().info()?.ends;
    return ends ? this.today() > ends : false;
  });

  constructor() {
    let prevEventId: string | undefined;
    effect(() => {
      const event = this.mainInfoComponent().info();
      if (!event || prevEventId === event.id) {
        return;
      } else if (event.resultDate) {
        this.showResultToast(event.resultDate);
      } else if (!event.isUserMember) {
        this.showJoinToast();
      }

      prevEventId = event?.id;
    });
  }

  ionViewWillEnter(): void {
    if (this.alreadyInit) {
      this.mainInfoComponent().refreshInfo();
      this.resultDirective()?.refresh();
      this.voteCalendarComponent()?.resetDates$.next(true);
    } else {
      this.alreadyInit = true;
    }
  }

  ionViewWillLeave(): void {
    this.dismissResultToast();
  }

  ionViewDidLeave(): void {
    this.tg.toggleClosingConfirm(false);
  }

  canDeactivate(): Observable<boolean> {
    const header = this.local.localizeSync(VotePageLocalize.LeaveQuestion);
    const message = this.local.localizeSync(VotePageLocalize.LoseUnsaved);
    return this.preventLeave
      ? this.confirm.createConfirm({ header, message })
      : of(true);
  }

  public onNoUnsavedChanges(noUnsaved: boolean): void {
    this.preventLeave = !noUnsaved;
    this.tg.toggleClosingConfirm(!noUnsaved);
  }

  protected dismissResultToast(): void {
    this.resultDateToast.dismiss();
  }

  private showResultToast(date: DateOnly): void {
    this.resultDateToast.show(date, () => {
      this.tabValue.set('info');
      this.resultDirective()?.showResultDate(date);
    });
  }

  private showJoinToast(): void {
    this.joinToast.show(this.eventId(), () => {
      this.mainInfoComponent().refreshInfo();
      this.mainInfoComponent().refreshUsers();
    });
  }
}
