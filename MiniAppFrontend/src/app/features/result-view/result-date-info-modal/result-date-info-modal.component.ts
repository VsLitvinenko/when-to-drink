import { booleanAttribute, Component, computed, inject, input, model, output, signal, viewChild } from '@angular/core';
import { ResultDateInfoRequestService } from './result-date-info-request.service';
import { ResultDate, ResultUser, ResultViewHelpers } from '../models';
import { IonChip, IonModal } from '@ionic/angular';
import { SharedFeatureModule } from 'src/app/shared';
import { UsersListComponent } from 'src/app/shared/components';
import { LocalizeService } from 'src/app/shared/localize';
import { ResultViewLocalize } from '../result-view.localize';
import { ToastService } from 'src/app/core/services';
import { ConfirmService } from 'src/app/core/confirm';
import { DateOnly } from 'src/app/shared/helpers';
import { filter, switchMap } from 'rxjs';

@Component({
  selector: 'app-result-date-info-modal',
  templateUrl: './result-date-info-modal.component.html',
  styleUrls: ['./result-date-info-modal.component.scss'],
  imports: [
    SharedFeatureModule,
    UsersListComponent,
    IonModal,
    IonChip,
  ]
})
export class ResultDateInfoModalComponent {
  public readonly eventId = input.required<string>();
  public readonly eventResult = model<DateOnly | null | undefined>(undefined);

  public readonly canEdit = input<boolean>(false, { transform: booleanAttribute });
  public readonly canNotify = input<boolean>(false, { transform: booleanAttribute });
  public readonly notified = output<Date>();

  private readonly ionModal = viewChild(IonModal);
  protected readonly resultDate = signal<ResultDate | null>(null);

  protected readonly isEventResult = computed(() => {
    const res = this.resultDate();
    const eventResult = this.eventResult();
    return res && eventResult ? res.date === eventResult : false;
  });

  protected timeModeIndexes = new Set<number>();
  protected readonly Helpers = ResultViewHelpers;

  private readonly request = inject(ResultDateInfoRequestService);
  private readonly local = inject(LocalizeService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly ResultViewLocalize = ResultViewLocalize;
  protected readonly dateFormat$ = this.local.localizeLongDateFormat$;

  public present(resultDate: ResultDate): void {
    const modal = this.ionModal();
    if (!modal) { return; }

    resultDate.users = resultDate.users.map((user, index) => ({ ...user, index}));
    this.resultDate.set(resultDate);
    modal.present();
  }

  public clearData(): void {
    this.resultDate.set(null);
    this.timeModeIndexes = new Set<number>();
  }

  public toggleUserMode(user: ResultUser): void {
    const index = (user as any).index;
    if (this.timeModeIndexes.has(index)) {
      this.timeModeIndexes.delete(index);
    } else {
      this.timeModeIndexes.add(index);
    }
  }

  public selectResultDate(date: DateOnly | null): void {
    this.request
      .selectResultDate(this.eventId(), date)
      .subscribe(() => this.eventResult.set(date));
  }

  public notifyResultDate(): void {
    const header = this.local.localizeSync(ResultViewLocalize.NotifyQuestion);
    const message = this.local.localizeSync(ResultViewLocalize.NotifyDetails);
    const okText = this.local.localizeSync(ResultViewLocalize.NotifyAction);
    const emptyMessage = this.local.localizeSync(ResultViewLocalize.NobodyToNotify);

    this.confirm.createConfirm({ header, message, okText }).pipe(
      filter(Boolean),
      switchMap(() => this.request.notifyResultDate(this.eventId()))
    ).subscribe((res) => {
      if (res.notificationCooldown) {
        this.notified.emit(new Date(res.notificationCooldown));
        const sentMessage = this.local.localizeSync(ResultViewLocalize.ResultNotified);
        this.toast.success(sentMessage, 'notifications-outline');
      } else {
        this.toast.light(emptyMessage, 'notifications-off-outline');
      }
    });
  }
}
