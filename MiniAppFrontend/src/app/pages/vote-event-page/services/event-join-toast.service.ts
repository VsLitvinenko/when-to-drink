import { inject, Service } from '@angular/core';
import { LocalizeService } from 'src/app/shared/localize';
import { ToastController, ToastOptions } from '@ionic/angular';
import { VotePageLocalize } from '../vote-event-page.localize';
import { HttpClient } from '@angular/common/http';
import { lastValueFrom, Observable } from 'rxjs';


@Service()
export class EventJoinToastService {
  private readonly toastController = inject(ToastController);
  private readonly local = inject(LocalizeService);
  private readonly http = inject(HttpClient);

  public async show(eventId: string, onJoinHandler: () =>  void): Promise<void> {
    const header = this.local.localizeSync(VotePageLocalize.JoinInvitation);
    const message = this.local.localizeSync(VotePageLocalize.YouCanVoteLater);
    const buttonText = this.local.localizeSync(VotePageLocalize.JoinAction);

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
        handler: () => lastValueFrom(this.joinEvent(eventId)).then(onJoinHandler),
      }],
    };

    this.toastController.create(options).then((t) => t.present());
  }

  private joinEvent(eventId: string): Observable<unknown> {
    return this.http.post<unknown>(`events/join/${eventId}`, {});
  }
}
