import { inject, Service } from '@angular/core';
import { LocalizeService } from 'src/app/shared/localize';
import { ToastController, ToastOptions } from '@ionic/angular';
import { VotePageLocalize } from '../vote-event-page.localize';
import { format } from 'date-fns';


@Service()
export class EventResultDateToastService {
  private readonly toastController = inject(ToastController);
  private readonly local = inject(LocalizeService);

  public show(resultDate: Date, onShowResults?: () => void): void {
    const header = this.local.localizeSync(VotePageLocalize.ResultDateSelected);
    const buttonText = this.local.localizeSync(VotePageLocalize.ShowResults);

    const message = this.local
      .localizeSync(VotePageLocalize.ResultDateMessage)
      .replace('{date}', format(new Date(resultDate), 'dd.MM.yyyy'));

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

    this.toastController.create(options).then((t) => t.present());
  }
}
