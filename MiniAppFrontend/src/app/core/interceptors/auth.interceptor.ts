import { HttpEvent, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { Observable, of, switchMap } from 'rxjs';
import { inject } from '@angular/core';
import { TelegramService } from '../services';
import { runtimeConfig } from '../runtime-config';

export function authInterceptor(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> {
  const headerName = 'Authorization';
  const tg = inject(TelegramService);
  // In browser (non-Telegram) mode the token is taken from localStorage:
  // localStorage.setItem('wtd.devTgToken', '<initData>')
  const initData$ = !runtimeConfig.isTelegramMiniApp
    ? of(localStorage.getItem('wtd.devTgToken') ?? '')
    : tg.initData$;

  return initData$.pipe(
    switchMap((data) => {
      const cloned = req.clone({ headers: req.headers.append(headerName, data )});
      return next(cloned);
    })
  );
}
