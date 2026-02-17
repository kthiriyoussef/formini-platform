import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BackLayoutComponent } from './back-layout/back-layout.component';
import { StatisticsComponent } from './statistics/statistics.component';
import { AdminEvaluationComponent } from './evaluation/admin-evaluation/admin-evaluation.component';

const routes: Routes = [
  {
    path: '',
    component: BackLayoutComponent,
    children: [
      {
        path: '',
        component: StatisticsComponent,
        data: { title: 'Tableau de bord' },
      },
       { path: 'evaluations', component: AdminEvaluationComponent },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class BackOfficeRoutingModule {}
