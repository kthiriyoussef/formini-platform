import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { BackOfficeRoutingModule } from './back-office-routing.module';
import { BackLayoutComponent } from './back-layout/back-layout.component';
import { SideBarComponent } from './side-bar/side-bar.component';
import { StatisticsComponent } from './statistics/statistics.component';
import { AdminEvaluationComponent } from './evaluation/admin-evaluation/admin-evaluation.component';


@NgModule({
  declarations: [
    BackLayoutComponent,
    StatisticsComponent,
    AdminEvaluationComponent,
    
  ],
  imports: [
    CommonModule,
    BackOfficeRoutingModule,
    SideBarComponent
  ]
})
export class BackOfficeModule { }
