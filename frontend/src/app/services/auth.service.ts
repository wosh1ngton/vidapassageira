import { Router } from '@angular/router';
import { UsuarioService } from './usuario.service';
import { OAuthService } from 'angular-oauth2-oidc';
import { UsuarioDTO } from '../model/usuario';
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthService {
  usuario: UsuarioDTO | null = null;
  private loginTriggered = false;
  private refreshEmAndamento: Promise<boolean> | null = null;

  constructor(
    private oauthService: OAuthService,
    private router: Router,
    private usuarioService: UsuarioService
  ) {}

  /**
   * Inicializa o serviço carregando o usuário se houver token válido
   */
  initialize() {
    if (this.oauthService.hasValidAccessToken()) {
      this.loadUser();
    }
  }

  initLoginFlow(returnUrl?: string) {

    if (this.loginTriggered) {
      return;
    }

    if (this.oauthService.hasValidAccessToken()) {
      this.loadUser();
      return;
    }

    this.loginTriggered = true;
    // O "state" volta do Keycloak apos o login e e usado para retornar a rota original
    this.oauthService.initCodeFlow(returnUrl ? encodeURIComponent(returnUrl) : undefined);
  }

  /**
   * Garante um access token valido: se expirou, tenta renova-lo com o refresh token.
   * Chamadas simultaneas compartilham a mesma renovacao.
   */
  garantirTokenValido(): Promise<boolean> {
    if (this.oauthService.hasValidAccessToken()) {
      return Promise.resolve(true);
    }
    return this.renovarToken();
  }

  renovarToken(): Promise<boolean> {
    if (!this.oauthService.getRefreshToken()) {
      return Promise.resolve(false);
    }
    if (!this.refreshEmAndamento) {
      this.refreshEmAndamento = this.oauthService
        .refreshToken()
        .then(() => true)
        .catch((err) => {
          console.warn('Falha ao renovar token:', err);
          return false;
        })
        .finally(() => (this.refreshEmAndamento = null));
    }
    return this.refreshEmAndamento;
  }

  /**
   * Rota para onde o usuario queria ir antes do login (enviada no state do OAuth).
   */
  consumirReturnUrl(): string | null {
    const state = this.oauthService.state;
    if (!state) return null;
    this.oauthService.state = '';
    try {
      const url = decodeURIComponent(state);
      return url.startsWith('/') ? url : null;
    } catch {
      return null;
    }
  }

  private loadUser() {
    const claims: any = this.oauthService.getIdentityClaims();

    if (!claims) return;

    this.usuario = {
      id: claims.sub,
      email: claims.email,
      username: claims.name || claims.preferred_username,
    };

    this.usuarioService
      .verificaSeUsuarioExiste(this.usuario.id)
      .subscribe((exists) => {
        if (!exists) {
          this.usuarioService.saveUsuarioAplicacao(this.usuario!).subscribe();
        }
      });
  }

  logout() {
    this.oauthService.logOut();
  }

  get token() {
    return this.oauthService.getAccessToken();
  }

  isAuthenticated(): boolean {
    return this.oauthService.hasValidAccessToken();
  }
}
