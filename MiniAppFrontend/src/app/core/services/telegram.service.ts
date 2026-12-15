import { inject, Injectable } from '@angular/core';
import { catchError, combineLatest, filter, finalize, map, Observable, of, shareReplay, switchMap, take, tap } from 'rxjs';
import { AppColorScheme } from './theme.service';
import { runtimeConfig } from '../runtime-config';
import { Localization } from 'src/app/shared/localize';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class TelegramService {

  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);

  private readonly tgBotUrl$ = this.http.get<any>('utils/bot-url').pipe(
    map((res) => res.botUrl),
    shareReplay(1)
  );

  public readonly miniApp$ = this.getTelegramMiniApp();

  public readonly initData$ = this.miniApp$.pipe(
    map((miniApp) => miniApp?.initData as string),
    filter(Boolean),
    shareReplay(1)
  );

  public readonly colorScheme$ = this.miniApp$.pipe(
    map((miniApp) => miniApp?.colorScheme as AppColorScheme),
    filter(Boolean),
    shareReplay(1)
  );

  public readonly userId$ = this.miniApp$.pipe(
    map((miniApp) => miniApp?.initDataUnsafe?.user?.id as number),
    filter(Boolean),
    shareReplay(1)
  );

  public readonly languageCode$ = this.miniApp$.pipe(
    map((miniApp) => miniApp?.initDataUnsafe?.user?.language_code as Localization),
    filter(Boolean),
    shareReplay(1)
  );

  public readonly writeAccess$ = this.miniApp$.pipe(
    map((miniApp) => {
      const allowed = miniApp?.initDataUnsafe?.user?.allows_write_to_pm;
      // the value comes as a boolean inside the parsed user object, but some
      // clients may keep it as a string from initData
      return allowed === true || allowed === 'true';
    }),
    shareReplay(1)
  );

  // requestWriteAccess() is available since Bot API 6.9
  public readonly canRequestWriteAccess$ = this.miniApp$.pipe(
    map((miniApp) => {
      return !!miniApp?.initData
        && typeof miniApp.requestWriteAccess === 'function'
        && !!miniApp.isVersionAtLeast?.('6.9');
    }),
    shareReplay(1)
  );

  // DeviceStorage is available since Bot API 9.0
  private readonly deviceStorage$ = this.miniApp$.pipe(
    map((miniApp) => {
      const storage = miniApp?.DeviceStorage;
      const supported = !!storage
        && typeof storage.getItem === 'function'
        && typeof storage.setItem === 'function'
        && !!miniApp.isVersionAtLeast?.('9.0');

      return supported ? storage : null;
    }),
    filter((storage) => storage !== null),
    shareReplay(1)
  );

  constructor() { }

  public initApp(): Observable<any> {
    return this.miniApp$.pipe(
      take(1),
      switchMap((miniApp) => of(window.location.pathname).pipe(
        // redirect if path is empty
        filter((path) => path === runtimeConfig.baseHref),
        tap(() => {
          const command = miniApp?.initDataUnsafe.start_param;
          if (command?.startsWith('event')) {
            const eventId = command.replace('event', '');
            this.router.navigate(['vote', eventId]);
          } else {
            this.router.navigate(['edit']);
          }
        }),
        // mark telegram that app is ready
        finalize(() => miniApp?.ready ? miniApp.ready() : null)
      ))
    );
  }

  public toggleClosingConfirm(confirm: boolean): void {
    this.miniApp$
      .pipe(take(1))
      .subscribe((miniApp) => {
        if (confirm) {
          miniApp?.enableClosingConfirmation();
        } else {
          miniApp?.disableClosingConfirmation();
        }
      });
  }

  public getEventTgLink(eventId: string): Observable<string> {
    return this.tgBotUrl$.pipe(map((botUrl) => `${botUrl}?startapp=event${eventId}`));
  }

  public shareEvent(eventId: string, eventName?: string): void {
    combineLatest([this.getEventTgLink(eventId), this.miniApp$])
      .pipe(take(1))
      .subscribe(([eventUrl, miniApp]) => {
        const url = `https://t.me/share/url?url=${eventUrl}&text=${eventName ?? ''}`;
        miniApp?.openTelegramLink(url);
      });
  }

  public getDeviceStorageItem(key: string): Observable<string | null> {
    return this.deviceStorage$.pipe(
      map((storage) => storage.getItem(key)),
      catchError(() => of(null))
    );
  }

  public setDeviceStorageItem(key: string, value: string): Observable<boolean> {
    return this.deviceStorage$.pipe(
      map((storage) => Boolean(storage.setItem(key, value))),
      catchError(() => of(false))
    );
  }

  // Shows the native Telegram popup asking the user to allow bot messages.
  // Emits true only when the user pressed "Allow".
  public requestWriteAccess(): Observable<boolean> {
    return this.miniApp$.pipe(
      take(1),
      switchMap((miniApp) => {
        if (!miniApp || typeof miniApp.requestWriteAccess !== 'function') {
          return of(false);
        }
        return new Observable<boolean>((subscriber) => {
          try {
            miniApp.requestWriteAccess((allowed: boolean) => {
              subscriber.next(allowed === true);
              subscriber.complete();
            });
          } catch {
            subscriber.next(false);
            subscriber.complete();
          }
        });
      })
    );
  }

  private getTelegramMiniApp(): Observable<any> {
    return !runtimeConfig.isTelegramMiniApp
      ? of(null)
      : of((window as any).Telegram?.WebApp).pipe(shareReplay(1));
  }
}
