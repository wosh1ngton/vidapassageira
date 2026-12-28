import { Routes } from '@angular/router';
import { DestinoComponent } from './componentes/viagem/destino/listar-destino/destino.component';
import { HomeComponent } from './componentes/home/home.component';
import { ListarViagemComponent } from './componentes/viagem/listar-viagem/listar-viagem.component';
import { PlanejarViagemComponent } from './componentes/viagem/planejar-viagem/planejar-viagem.component';
import { DescobrirViagemComponent } from './componentes/viagem/descobrir-viagem/descobrir-viagem.component';
import { RegistroComponent } from './componentes/registro/registro.component';
import { PageNotFoundComponent } from './componentes/shared/page-not-found/page-not-found.component';
import { TermosComponent } from './componentes/legal/termos/termos.component';
import { PrivacidadeComponent } from './componentes/legal/privacidade/privacidade.component';
import { ConfiguracoesComponent } from './componentes/configuracoes/configuracoes.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
    {
        path: '',
        component: HomeComponent,
    },
    {
        path: 'home',
        component: HomeComponent
    },
    {
        path: 'registro',
        component: RegistroComponent
    },
    {
        path: 'viagens',
        component: ListarViagemComponent,
        canActivate: [authGuard],
    },
    {
        path: 'destinos',
        component: DestinoComponent,
        canActivate: [authGuard],
    },
    {
        path: 'descobrir',
        component: DescobrirViagemComponent,
    },
    {
        path: 'planejar/:id',
        component: PlanejarViagemComponent,
        canActivate: [authGuard],
    },
    {
        path: 'configuracoes',
        component: ConfiguracoesComponent,
        canActivate: [authGuard],
    },
    {
        path: 'termos',
        component: TermosComponent
    },
    {
        path: 'privacidade',
        component: PrivacidadeComponent
    },
    {
        path: '**',
        component: PageNotFoundComponent
    }
];
