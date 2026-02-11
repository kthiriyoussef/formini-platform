import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BackLayoutComponent } from './back-layout/back-layout.component';

const routes: Routes = [
    {
      path: '',
      component: BackLayoutComponent,
      children: [
      ]
    }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BackOfficeRoutingModule { }
