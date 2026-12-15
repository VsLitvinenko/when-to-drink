import { HttpEvent, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { runtimeConfig } from '../runtime-config';
import { Observable } from 'rxjs';

export function apiUrlInterceptor(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> {
  const url = `${runtimeConfig.apiUrl}/${req.url}`;
  const cloned = req.clone({ url });
  return next(cloned);
}
