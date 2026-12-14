import { inject, Service } from '@angular/core';
import { LocalizeService } from 'src/app/shared/localize';
import { ToastController, ToastOptions } from '@ionic/angular';
import { VotePageLocalize } from '../vote-event-page.localize';
import { DateOnly, formatDateOnlyRu } from 'src/app/shared/helpers';


@Service()
export class EventResultDateToastService {
  private readonly toastController = inject(ToastController);
  private readonly local = inject(LocalizeService);
  private toastRef?: any;

  public async show(resultDate: DateOnly, onShowResults?: () => void): Promise<void> {
    const header = this.local.localizeSync(VotePageLocalize.ResultDateSelected);
    const buttonText = this.local.localizeSync(VotePageLocalize.Results);

    const message = this.local
      .localizeSync(VotePageLocalize.ResultDateMessage)
      .replace('{date}', formatDateOnlyRu(resultDate));

    const options: ToastOptions = {
      header,
      message,
      duration: 0,
      mode: 'ios',
      color: 'light',
      position: 'bottom',
      swipeGesture: 'vertical',
      cssClass: 'result-date-toast',
      buttons: [{
        text: buttonText,
        handler: onShowResults,
      }],
    };

    this.toastRef = await this.toastController.create(options);
    this.toastRef.present();
  }

  public dismiss(): void {
    if (this.toastRef) {
      this.toastRef.dismiss();
      this.toastRef = undefined;
    }
  }
}
