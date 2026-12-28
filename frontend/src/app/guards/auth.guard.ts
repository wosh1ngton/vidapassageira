import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Protege rotas que exigem usuario autenticado.
 * Se o access token expirou, tenta renova-lo; se nao for possivel,
 * inicia o login e retorna para a rota solicitada apos autenticar.
 */
export const authGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);

  if (await authService.garantirTokenValido()) {
    return true;
  }

  authService.initLoginFlow(state.url);
  return false;
};
