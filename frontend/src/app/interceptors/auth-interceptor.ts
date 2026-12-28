import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Router } from "@angular/router";
import { OAuthService } from "angular-oauth2-oidc";
import { catchError, from, Observable, switchMap, throwError } from "rxjs";
import { AuthService } from "../services/auth.service";

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
    constructor(
        private oauthService: OAuthService,
        private authService: AuthService,
        private router: Router
    ) { }

    intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
        // Requisicoes ao Keycloak (discovery, token, certs) passam sem alteracao
        if (!this.isApiRequest(req)) {
            return next.handle(req);
        }

        return next.handle(this.comToken(req)).pipe(
            catchError((err: unknown) => {
                if (!(err instanceof HttpErrorResponse) || err.status !== 401) {
                    return throwError(() => err);
                }

                // Token recusado (normalmente expirado): renova e repete a requisicao uma vez
                return from(this.authService.renovarToken()).pipe(
                    switchMap((renovado) => {
                        if (renovado) {
                            return next.handle(this.comToken(req));
                        }
                        this.authService.initLoginFlow(this.router.url);
                        return throwError(() => err);
                    })
                );
            })
        );
    }

    private comToken(req: HttpRequest<any>): HttpRequest<any> {
        const accessToken = this.oauthService.getAccessToken();
        if (!accessToken) {
            return req;
        }
        return req.clone({
            setHeaders: { Authorization: `Bearer ${accessToken}` },
        });
    }

    private isApiRequest(req: HttpRequest<any>): boolean {
        return req.url.includes('/api/');
    }
}
