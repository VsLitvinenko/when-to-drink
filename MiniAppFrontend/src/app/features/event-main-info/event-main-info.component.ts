import { ChangeDetectionStrategy, Component, EventEmitter, inject, input, linkedSignal, Output } from '@angular/core';
import { filter, finalize, from, map, of, shareReplay, startWith, Subject, switchMap, take, tap, timer } from 'rxjs';
import { IonAccordion, IonAccordionGroup, IonAvatar, IonPopover } from '@ionic/angular';
import { SharedFeatureModule } from 'src/app/shared';
import { AvatarsListComponent } from 'src/app/shared/components';
import { EventMainInfoLocalize } from './event-main-info.localize';
import { SmallToolsService, TelegramService, ToastService } from 'src/app/core/services';
import { EventMainInfoRequestService } from './event-main-info-request.service';
import { FeatureLoadDirective, ImgLoadDirective } from 'src/app/shared/directives';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { EventJoinToastService } from './event-join-toast.service';
import { EventMembersModalComponent } from '../event-members-modal';
import { LocalizeService } from 'src/app/shared/localize';
import { ConfirmService } from 'src/app/core/confirm';
import { DbImageSrcPipe } from 'src/app/shared/pipes';
import { Router } from '@angular/router';

@Component({
  selector: 'app-event-main-info',
  templateUrl: './event-main-info.component.html',
  styleUrls: ['./event-main-info.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SharedFeatureModule,
    IonAccordionGroup,
    IonAccordion,
    IonAvatar,
    IonPopover,
    EventMembersModalComponent,
    AvatarsListComponent,
    ImgLoadDirective,
    DbImageSrcPipe,
  ],
})
export class EventMainInfoComponent {
  public readonly eventId = input.required<string>();
  private readonly eventId$ = toObservable(this.eventId);

  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly tg = inject(TelegramService);
  private readonly request = inject(EventMainInfoRequestService);
  private readonly featureLoad = inject(FeatureLoadDirective, { optional: true });

  @Output() refresh = new EventEmitter<void>();
  private refreshInfo$ = new Subject<boolean>();
  private refreshUsers$ = new Subject<boolean>();

  private readonly info$ = this.refreshInfo$.pipe(
    startWith(true),
    switchMap(() => this.eventId$),
    tap(() => this.featureLoad?.incrLoading()),
    switchMap((eventId) =>
      this.request.getEventInfo(eventId)
        .pipe(finalize(() => this.featureLoad?.decrLoading()))
    ),
    tap((event) => {
      if (!event.isUserMember) {
        this.joinToastService.show(event.id, () => {
          this.refreshInfo();
          this.refreshUsers();
        });
      }
    }),
    shareReplay(1)
  );

  private readonly users$ = this.refreshUsers$.pipe(
    startWith(true),
    switchMap(() => this.eventId$),
    tap(() => this.featureLoad?.incrLoading()),
    switchMap((eventId) =>
      this.request.getEventUsers(eventId)
        .pipe(finalize(() => this.featureLoad?.decrLoading()))
    ),
    shareReplay(1)
  );


  public readonly info = toSignal(this.info$);
  public readonly users = toSignal(this.users$);

  private readonly local = inject(LocalizeService);
  public readonly localizeFormat$ = this.local.localizationWithFormat$;
  public readonly EventMainInfoLocalize = EventMainInfoLocalize;

  private readonly tools = inject(SmallToolsService);
  private readonly joinToastService = inject(EventJoinToastService);
  public readonly daysOfWeek = this.tools.daysOfWeek;

  private readonly notifyCooldownDate = linkedSignal(() => {
    const info = this.info();
    return info?.notificationCooldown
      ? new Date(info.notificationCooldown)
      : null;
  });

  protected readonly canNotify$ = toObservable(this.notifyCooldownDate).pipe(
    switchMap((date) => date
      ? timer(date).pipe(map(() => true), startWith(false))
      : of(true)
    )
  );

  constructor() {}

  public refreshInfo(): void {
    this.refreshInfo$.next(true);
  }

  public refreshUsers(): void {
    this.refreshUsers$.next(true);
  }

  public copyToClipboard(): void {
    this.tg.getEventTgLink(this.eventId())
      .pipe(
        switchMap((link) => from(navigator.clipboard.writeText(link))),
        take(1)
      )
      .subscribe(() => {
        const toastMessage = this.local.localizeSync(EventMainInfoLocalize.ClipboardLink);
        this.toast.light(toastMessage, 'clipboard-outline')
      });
  }

  public share(): void {
    if (this.eventId()) {
      this.tg.shareEvent(this.eventId(), this.info()?.name);
    }
  }

  public notifyMembers(): void {
    const header = this.local.localizeSync(EventMainInfoLocalize.NotifyQuestion);
    const message = this.local.localizeSync(EventMainInfoLocalize.NotifyDetails);
    const okText = this.local.localizeSync(EventMainInfoLocalize.NotifyAction);
    const sentMessage = this.local.localizeSync(EventMainInfoLocalize.NotificationSent);
    const emptyMessage = this.local.localizeSync(EventMainInfoLocalize.AllAnswered);

    this.confirm.createConfirm({ header, message, okText }).pipe(
      filter(Boolean),
      tap(() => this.featureLoad?.incrLoading()),
      switchMap(() => this.request.notifyMembers(this.eventId())),
      finalize(() => this.featureLoad?.decrLoading())
    ).subscribe((res) => {
      if (res.notificationCooldown) {
        this.notifyCooldownDate.set(new Date(res.notificationCooldown));
      }
      if (res.notified > 0) {
        this.toast.success(sentMessage, 'notifications-outline');
      } else {
        this.toast.light(emptyMessage, 'checkmark-outline');
      }
    });
  }

  public redirectToEdit(): void {
    const queryParams = { eventId: this.eventId() };
    this.router.navigate(['edit'], { queryParams });
  }

  public leaveEvent(): void {
    const header = this.local.localizeSync(EventMainInfoLocalize.LeaveQuestion);
    const message = this.local.localizeSync(EventMainInfoLocalize.YouCanJoinLater);
    const okText = this.local.localizeSync(EventMainInfoLocalize.Leave);
    const toastMessage = this.local.localizeSync(EventMainInfoLocalize.EventWasLeft);

    this.confirm.createConfirm({ header, message, okText, okDanger: true }).pipe(
      filter(Boolean),
      tap(() => this.featureLoad?.incrLoading()),
      switchMap(() => this.request.leaveEvent(this.eventId())),
      tap(() => this.toast.info(toastMessage, 'log-out-outline')),
      finalize(() => this.featureLoad?.decrLoading())
    ).subscribe(() => {
      this.refreshInfo();
      this.refreshUsers();
      this.refresh.emit(void 0);
    });
  }

  public deleteEvent(): void {
    const header = this.local.localizeSync(EventMainInfoLocalize.DeleteQuestion);
    const message = this.local.localizeSync(EventMainInfoLocalize.CannotBeUndone);
    const okText = this.local.localizeSync(EventMainInfoLocalize.Delete);
    const toastMessage = this.local.localizeSync(EventMainInfoLocalize.EventWasDeleted);

    this.confirm.createConfirm({ header, message, okText, okDanger: true }).pipe(
      filter(Boolean),
      tap(() => this.featureLoad?.incrLoading()),
      switchMap(() => this.request.deleteEvent(this.eventId())),
      tap(() => this.toast.info(toastMessage, 'trash-outline')),
      finalize(() => this.featureLoad?.decrLoading())
    ).subscribe(() => this.router.navigate(['edit']))
  }

}
