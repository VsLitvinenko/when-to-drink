import { bootstrapApplication } from '@angular/platform-browser';
import { RouteReuseStrategy, provideRouter, withPreloading, PreloadAllModules, withComponentInputBinding } from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { apiUrlInterceptor, authInterceptor, errorsHandleInterceptor } from './app/core/interceptors';
import { inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { routes } from './app/app.routes';
import { AppComponent } from './app/app.component';
import { runtimeConfig } from './app/core/runtime-config';
import { provideConfirmService } from './app/core/confirm';
import { TelegramService } from './app/core/services';
import { registerLocaleData } from '@angular/common';
import localeRu from '@angular/common/locales/ru';


registerLocaleData(localeRu);

bootstrapApplication(AppComponent, {
  providers: [
    {
      provide: RouteReuseStrategy,
      useClass: IonicRouteStrategy,
    },
    provideZoneChangeDetection(),
    provideAnimations(),
    provideIonicAngular(),
    provideRouter(
      routes,
      withPreloading(PreloadAllModules),
      withComponentInputBinding()
    ),
    provideHttpClient(
      withXhr(),
      withInterceptors([
        apiUrlInterceptor,
        authInterceptor,
        errorsHandleInterceptor,
      ])
    ),
    provideConfirmService(runtimeConfig.isTelegramMiniApp),
    provideAppInitializer(() => {
      const tg = inject(TelegramService);
      return tg.initApp();
    }),
  ],
});
