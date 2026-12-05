import { inject, Service } from '@angular/core';
import { LocalizeService } from 'src/app/shared/localize';
import { ToastController, ToastOptions } from '@ionic/angular';
import { EventMainInfoRequestService } from './event-main-info-request.service';
import { EventMainInfoLocalize } from './event-main-info.localize';
import { lastValueFrom } from 'rxjs';

@Service()
export class EventJoinToastService {
  private readonly toastController = inject(ToastController);
  private readonly request = inject(EventMainInfoRequestService);
  private readonly local = inject(LocalizeService);

  public async show(eventId: string, onJoinHandler: () =>  void): Promise<void> {
    const header = this.local.localizeSync(EventMainInfoLocalize.JoinInvitation);
    const message = this.local.localizeSync(EventMainInfoLocalize.YouCanVoteLater);
    const buttonText = this.local.localizeSync(EventMainInfoLocalize.JoinAction);

    const options: ToastOptions = {
      header,
      message,
      duration: 0,
      mode: 'ios',
      color: 'light',
      position: 'bottom',
      swipeGesture: 'vertical',
      cssClass: 'join-event-toast',
      buttons: [{
        text: buttonText,
        handler: () => lastValueFrom(this.request.joinEvent(eventId)).then(onJoinHandler),
      }],
    };

    this.toastController.create(options).then((t) => t.present());
  }
}
