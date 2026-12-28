import { ApplicationConfig, inject, LOCALE_ID, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import { routes } from './app.routes';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { OAuthService, OAuthStorage, provideOAuthClient } from 'angular-oauth2-oidc';
import { AuthInterceptor } from './interceptors/auth-interceptor';
import { provideMarkdown } from 'ngx-markdown';
import { CustomTheme } from './shared/theme';
import { DialogService } from 'primeng/dynamicdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { authCodeFlowConfig } from './auth-config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideAnimationsAsync(),
    providePrimeNG({
      theme: {
        preset: CustomTheme ,
        options: {
          prefix: 'p',
          darkModeSelector: 'system',
          cssLayer: false,
          
        },
      },
    }),   
    
    provideMarkdown(),
    provideOAuthClient(),
    // Persiste tokens entre abas e reaberturas do navegador (padrao seria sessionStorage)
    { provide: OAuthStorage, useFactory: () => localStorage },
    provideHttpClient(withInterceptorsFromDi()),   
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true,
    },
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    DialogService,
    MessageService,
    ConfirmationService,
    provideAppInitializer(async () => {
      const oauth = inject(OAuthService);
      oauth.configure(authCodeFlowConfig);
      oauth.setupAutomaticSilentRefresh();
      await oauth.loadDiscoveryDocumentAndTryLogin();

      // Ao reabrir o app com access token expirado, renova antes das primeiras chamadas a API
      if (!oauth.hasValidAccessToken() && oauth.getRefreshToken()) {
        try {
          await oauth.refreshToken();
        } catch (err) {
          console.warn('Nao foi possivel renovar a sessao:', err);
        }
      }
    }),
  ],
};
