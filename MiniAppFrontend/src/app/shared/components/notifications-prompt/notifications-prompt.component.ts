import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NotificationsPromptLocalize } from './notifications-prompt.localize';
import { NotificationPermissionService } from 'src/app/core/services';
import { IonButton, IonIcon } from '@ionic/angular';
import { LocalizePipe } from '../../localize';

@Component({
  selector: 'app-notifications-prompt',
  templateUrl: './notifications-prompt.component.html',
  styleUrls: ['./notifications-prompt.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonButton,
    IonIcon,
    LocalizePipe,
],
  host: {
    '[class.hidden]': '!visible()',
  },
})
export class NotificationsPromptComponent {
  protected readonly NotificationsPromptLocalize = NotificationsPromptLocalize;
  private readonly permission = inject(NotificationPermissionService);

  public readonly visible = this.permission.visible;
  protected readonly busy = this.permission.isBusy;

  protected request(): void {
    this.permission.request();
  }

  protected dismiss(): void {
    this.permission.dismiss();
  }

  protected dismissForever(): void {
    this.permission.dismissForever();
  }
}
