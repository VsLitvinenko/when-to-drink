import { Component, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { PageCommonModule } from 'src/app/shared';
import { EditEventFormComponent } from 'src/app/features/edit-event-form';
import { IonButton, ViewDidLeave } from '@ionic/angular';
import { LocalizeService } from 'src/app/shared/localize';
import { TelegramService, ToastService } from 'src/app/core/services';
import { EditEventPageLocalize } from './edit-event-page.localize';
import { Router } from '@angular/router';
import { from, Observable, of, switchMap, take } from 'rxjs';
import { ConfirmService } from 'src/app/core/confirm';

@Component({
  selector: 'app-edit-event-page',
  templateUrl: './edit-event-page.component.html',
  styleUrls: ['./edit-event-page.component.scss'],
  imports: [
    PageCommonModule,
    EditEventFormComponent,
    IonButton,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    class: 'app-page-inner',
  },
})
export class EditEventPageComponent implements ViewDidLeave {
  // query param input
  public readonly eventId = input<string | undefined>();

  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly tg = inject(TelegramService);
  private readonly confirm = inject(ConfirmService);
  
  private readonly local = inject(LocalizeService);
  public readonly EditEventPageLocalize = EditEventPageLocalize;

  private preventLeave = false;

  constructor() { }

  ionViewDidLeave(): void {
    this.tg.toggleClosingConfirm(false);
  }

  canDeactivate(): Observable<boolean> {
    const header = this.local.localizeSync(EditEventPageLocalize.LeaveQuestion);
    const message = this.local.localizeSync(EditEventPageLocalize.LoseUnsaved);
    return this.preventLeave
      ? this.confirm.createConfirm({ header, message })
      : of(true);
  }

  public onNoUnsavedChanges(noUnsaved: boolean): void {
    this.preventLeave = !noUnsaved;
    this.tg.toggleClosingConfirm(!noUnsaved);
  }

  public copyToClipboard(): void {
    this.tg.getEventTgLink(this.eventId()!)
      .pipe(
        switchMap((link) => from(navigator.clipboard.writeText(link))),
        take(1)
      )
      .subscribe(() => {
        const toastMessage = this.local.localizeSync(EditEventPageLocalize.ClipboardLink);
        this.toast.light(toastMessage, 'clipboard-outline')
      });
  }

  public share(): void {
    if (this.eventId()) {
      this.tg.shareEvent(this.eventId() as string);
    }
  }

  public redirectToEvent(): void {
    this.router.navigate(['vote', this.eventId()]);
  }

}
