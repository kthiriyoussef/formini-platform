import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { BackOfficeRoutingModule } from './back-office-routing.module';
import { BackLayoutComponent } from './back-layout/back-layout.component';
import { SideBarComponent } from './side-bar/side-bar.component';


@NgModule({
  declarations: [
    BackLayoutComponent,
    SideBarComponent
  ],
  imports: [
    CommonModule,
    BackOfficeRoutingModule
  ]
})
export class BackOfficeModule { }
