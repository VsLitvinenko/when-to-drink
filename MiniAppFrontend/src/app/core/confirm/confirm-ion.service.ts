import { Injectable, inject } from '@angular/core';
import { AlertController } from '@ionic/angular';
import { ConfirmOptions, ConfirmService } from './confirm.service';
import { Observable, Subject } from 'rxjs';


@Injectable()
export class ConfirmIonService extends ConfirmService {
  private readonly alert = inject(AlertController);

  constructor() { super(); }

  public createConfirm(options: ConfirmOptions): Observable<boolean> {
    const { header, message, cancelText, okText, okDanger } = this.resolveOptions(options);
    const res$ = new Subject<boolean>();
    this.alert.create({
      mode: 'ios',
      header,
      message,
      backdropDismiss: false,
      buttons: [
        {
          text: cancelText ?? this.cancelText,
          role: 'cancel',
          handler: () => {
            res$.next(false);
            res$.complete();
          },
        },
        {
          text: okText ?? 'OK',
          role: okDanger ? 'destructive' : undefined,
          handler: () => {
            res$.next(true);
            res$.complete();
          },
        },
      ],
    }).then((ref) => ref.present());
    return res$.asObservable();
  }
}
