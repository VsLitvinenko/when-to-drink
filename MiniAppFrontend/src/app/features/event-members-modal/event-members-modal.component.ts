import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SharedFeatureModule } from 'src/app/shared';
import { UsersListComponent } from 'src/app/shared/components';
import { EventUser } from '../event-main-info/event-main-info-request.service';
import { EventMembersModalRequestService } from './event-members-modal-request.service';
import { EventMembersModalLocalize } from './event-members-modal.localize';
import { IonAvatar, IonModal, IonSkeletonText } from '@ionic/angular';
import { LocalizeService } from 'src/app/shared/localize';
import { ImgLoadDirective } from 'src/app/shared/directives';
import { DbImageSrcPipe, SortByPipe } from 'src/app/shared/pipes';
import { dateOnlyMonthKey } from 'src/app/shared/helpers';
import { ResultViewHelpers } from '../result-view';
import { groupBy } from 'lodash';
import { of } from 'rxjs';


@Component({
  selector: 'app-event-members-modal',
  templateUrl: './event-members-modal.component.html',
  styleUrls: ['./event-members-modal.component.scss'],
  providers: [EventMembersModalRequestService],
  imports: [
    SharedFeatureModule,
    IonModal,
    IonAvatar,
    SortByPipe,
    ImgLoadDirective,
    DbImageSrcPipe,
    UsersListComponent,
    IonSkeletonText,
  ],
})
export class EventMembersModalComponent {
  public readonly eventId = input.required<string>();
  public readonly users = signal<EventUser[]>([]);

  private readonly request = inject(EventMembersModalRequestService);
  protected readonly selectedUser = signal<EventUser | null>(null);
  protected readonly userNgClass = (u: EventUser) => ({ 'not-active': !u.alreadyVoted });

  private readonly loc = inject(LocalizeService);
  protected readonly localizeFormat$ = this.loc.localizationWithFormat$;

  protected readonly userVote = rxResource({
    params: () => {
      const userId = this.selectedUser()?.id;
      const eventId = this.eventId();
      return userId ? { eventId, userId } : undefined;
    },
    stream: ({ params }) => params.userId
      ? this.request.getUserVote(params.eventId, params.userId)
      : of(undefined),
  });

  protected readonly groupedDates = computed(() => {
    const dates = this.userVote.value()?.dates ?? [];
    return groupBy(dates, (d) => dateOnlyMonthKey(d.date));
  });

  private readonly modalRef = viewChild(IonModal);

  protected readonly Helpers = ResultViewHelpers;
  protected readonly EventMembersModalLocalize = EventMembersModalLocalize

  constructor() { }

  public show(users: EventUser[]): void {
    this.users.set(users);
    this.modalRef()?.present();
  }

  public reset(): void {
    this.users.set([]);
    this.selectedUser.set(null);
    this.request.reset();
  }

}
