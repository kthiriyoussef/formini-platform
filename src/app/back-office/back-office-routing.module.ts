import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BackLayoutComponent } from './back-layout/back-layout.component';
import { StatisticsComponent } from './statistics/statistics.component';
import { LocationListComponent } from './SessionPlanning/location/location-list/location-list.component';
import { LocationFormComponent } from './SessionPlanning/location/location-form/location-form.component';
import { DashboardComponent } from './SessionPlanning/dashboard/dashboard.component';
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
      //Session
      { path: 'locations', component: LocationListComponent },
      { path: 'locations/new', component: LocationFormComponent },
      { path: 'locations/edit/:id', component: LocationFormComponent },
      { path: 'dashboardSession', component: DashboardComponent },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class BackOfficeRoutingModule {}
