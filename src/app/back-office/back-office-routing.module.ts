import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BackLayoutComponent } from './back-layout/back-layout.component';
import { StatisticsComponent } from './statistics/statistics.component';

const routes: Routes = [
    {
      path: '',
      component: BackLayoutComponent,
      children: [
       {
        path: 'statistiques',
        component: StatisticsComponent,
        data: { title: 'Tableau de bord' }
      }
      ]
    }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BackOfficeRoutingModule { }
