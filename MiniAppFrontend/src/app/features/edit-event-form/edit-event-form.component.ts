import { IonDatetime, IonDatetimeButton, IonInput, IonModal, IonSpinner, IonTextarea, IonCheckbox, IonSelect, IonSelectOption } from '@ionic/angular';
import { EdiEventFormRequestService, EventBody, EventInfo } from './edit-event-form-request.service';
import { Component, computed, inject, input, linkedSignal, Output, signal } from '@angular/core';
import { disabled, form, FormField, required, validateTree} from '@angular/forms/signals';
import { ImageLoaderComponent } from 'src/app/shared/components';
import { rxResource, toObservable } from '@angular/core/rxjs-interop';
import { SharedFeatureModule } from 'src/app/shared';
import { DbImageSrcPipe } from 'src/app/shared/pipes';
import { LocalizeService } from 'src/app/shared/localize';
import { EditEventFormLocalize } from './edit-event-form.localize';
import { SmallToolsService, ToastService } from 'src/app/core/services';
import { ActivatedRoute, NavigationExtras, Router } from '@angular/router';
import { map, Observable, of, switchMap, tap } from 'rxjs';
import { formatDateOnly } from 'src/app/shared/helpers';
import { addMonths } from 'date-fns';
import { isEqual } from 'lodash';


const emptyEventForm = (): EventBody => ({
  name: '',
  description: '',
  starts: formatDateOnly(new Date()),
  ends: formatDateOnly(addMonths(new Date(), 1)),
  specifyDaysOfWeek: false,
  isoDaysOfWeek: [],
});

const infoToFormValue = (event: EventInfo): EventBody => ({
  name: event.name,
  starts: event.starts,
  ends: event.ends,
  description: event.description ?? '',
  specifyDaysOfWeek: event.specifyDaysOfWeek ?? false,
  isoDaysOfWeek: event.isoDaysOfWeek ?? [],
});

@Component({
  selector: 'app-edit-event-form',
  templateUrl: './edit-event-form.component.html',
  styleUrls: ['./edit-event-form.component.scss'],
  imports: [
    SharedFeatureModule,
    IonInput,
    IonModal,
    IonDatetime,
    IonDatetimeButton,
    IonTextarea,
    IonSpinner,
    IonCheckbox,
    IonSelect,
    IonSelectOption,
    FormField,
    ImageLoaderComponent,
    DbImageSrcPipe,
  ],
})
export class EditEventFormComponent {
  public readonly eventId = input<string | undefined>(undefined);

  protected readonly eventInfoResource = rxResource({
    params: () => ({ id: this.eventId() }),
    stream: ({ params }) => params.id
      ? this.request.getEventInfo(params.id)
      : of(null)
  });

  // signal to save form initial value
  protected readonly eventInfo = linkedSignal<EventInfo | null>(() => {
    return this.eventInfoResource.hasValue() ? this.eventInfoResource.value() : null;
  });

  // signal with actual form values
  protected readonly eventInfoModel = linkedSignal<EventBody>(() => {
    const info = this.eventInfo();
    return info ? infoToFormValue(info) : emptyEventForm();
  });

  // signal form
  protected readonly InvalidDatesError = 'datesStartAfterEnd';
  public readonly eventForm = form(this.eventInfoModel, (path) => {
    disabled(path, { when: () => this.loading() || this.eventInfoResource.isLoading() });

    required(path.name);
    required(path.starts);
    required(path.ends);

    validateTree(path, (ctx) => {
      const starts = ctx.valueOf(path.starts);
      const ends = ctx.valueOf(path.ends);
      return starts >= ends ? { kind: this.InvalidDatesError } : null;
    });
  });

  // avatar file value
  protected readonly eventAvatarFile = signal<File | null>(null);
  private readonly isAvatarUpdated = signal<boolean>(false);

  private readonly request = inject(EdiEventFormRequestService);
  protected readonly loading = signal<boolean>(false);

  private readonly local = inject(LocalizeService);
  protected readonly localizeFormat$ = this.local.localizationWithFormat$;
  protected readonly EditEventFormLocalize = EditEventFormLocalize;

  private readonly toast = inject(ToastService);
  private readonly tools = inject(SmallToolsService);
  public readonly daysOfWeek = this.tools.daysOfWeek.map((date, i) => ({ date, value: i + 1, }));

  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);

  protected readonly noUnsaved = computed<boolean>(() => {
    const compareVal = this.eventInfo() ?? emptyEventForm();
    const formValue = this.eventInfoModel();

    const formWasUpdated = () => !Object.entries(formValue).every(([key, value]) => {
      const infoValue = (compareVal as any)[key];
      return isEqual(infoValue, value);
    });

    return !this.isAvatarUpdated() && !formWasUpdated();
  });

  @Output() noUnsavedChanges = toObservable(this.noUnsaved);

  protected onAvatarUpdate(event: File | null): void {
    // is avatar was null before
    this.eventAvatarFile.set(event);
    this.isAvatarUpdated.set(!(event === null && !this.eventInfo()?.avatarUrl));
  }

  protected saveChanges(): void {
    const eventId = this.eventId();
    const formValue = this.eventInfoModel();

    const mainRequest$ = eventId
      ? this.request.updateEvent(eventId, formValue)
      : this.request.createEvent(formValue);

    this.loading.set(true);

    mainRequest$.pipe(
      switchMap((res) => this.getAvatarRequest(res.id).pipe(
        // update image if needed
        map((avatarUrl) => ({ ...res, avatarUrl }))
      )),
      tap(() => this.loading.set(false))
    ).subscribe((res) => this.onSaved(res));
  }

  private getAvatarRequest(eventId: string): Observable<string | null> {
    const file = this.eventAvatarFile();

    if (file !== null) {
      // load new avatar
      return this.request.uploadEventAvatar(eventId, file).pipe(map((r) => r.avatarUrl ?? null))
    } else if (this.isAvatarUpdated()) {
      // remove avatar
      return this.request.deleteEventAvatar(eventId).pipe(map(() => null));
    } else {
      return of(this.eventInfo()?.avatarUrl ?? null);
    }
  }

  private onSaved(event: EventInfo): void {
    const mes = this.local.localizeSync(EditEventFormLocalize.HasBeenSaved);
    this.toast.info(mes, 'cloud-done-outline');

    this.eventInfo.set(event);
    this.eventAvatarFile.set(null);
    this.isAvatarUpdated.set(false);

    this.updateIdQueryParam(event.id);
  }

  private updateIdQueryParam(eventId: string): void {
    const options: NavigationExtras = {
      queryParams: { eventId },
      relativeTo: this.activatedRoute,
      queryParamsHandling: 'merge',
    };
    this.router.navigate([], options);
  }
}
