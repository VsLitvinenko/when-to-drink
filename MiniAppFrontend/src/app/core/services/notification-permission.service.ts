import { computed, DestroyRef, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TelegramService } from './telegram.service';
import { map, take } from 'rxjs';

// DeviceStorage key: the user asked not to show the notifications banner anymore.
const HIDDEN_FOREVER_KEY = 'notificationsPromptHiddenForever';

@Injectable({
  providedIn: 'root'
})
export class NotificationPermissionService {
  private readonly tg = inject(TelegramService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly grantedSignal = toSignal(this.tg.writeAccess$, { initialValue: false });
  private readonly canRequestSignal = toSignal(this.tg.canRequestWriteAccess$, { initialValue: false });

  private readonly hiddenForever = toSignal(
    this.tg.getDeviceStorageItem(HIDDEN_FOREVER_KEY).pipe(map((v) => v === '1')),
    { initialValue: false }
  );

  private readonly dismissed = signal(false);
  private readonly busy = signal(false);

  public readonly granted = linkedSignal(() => this.grantedSignal());
  public readonly canRequest = computed(() => this.canRequestSignal());
  public readonly isBusy = computed(() => this.busy());

  public readonly visible = computed(() =>
    this.canRequest() &&
    !this.granted() &&
    !this.dismissed() &&
    !this.hiddenForever()
  );

  constructor() {
    // Safety net: if the client never answers the native popup, the app becomes
    // visible again when the user returns to it, so the request must not stay busy.
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        this.busy.set(false);
      }
    };

    const event = 'visibilitychange';
    document.addEventListener(event, onVisibilityChange);
    this.destroyRef.onDestroy(() => document.removeEventListener(event, onVisibilityChange));
  }

  // Asks the user for write access with the native Telegram popup.
  public request(): void {
    if (this.busy() || this.granted()) {
      return;
    }

    this.busy.set(true);
    this.tg.requestWriteAccess()
      .pipe(take(1))
      .subscribe((allowed) => {
        this.busy.set(false);
        this.granted.set(allowed);
      });
  }

  public dismiss(): void {
    this.dismissed.set(true);
  }

  public dismissForever(): void {
    this.tg.setDeviceStorageItem(HIDDEN_FOREVER_KEY, '1')
      .pipe(take(1))
      .subscribe(() => this.dismissed.set(true));
  }
}
