import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { PagesRoutingModule } from './pages-routing.module';
import { DashboardComponent } from './dashboard/dashboard.component';
import { NotFoundComponent } from './not-found/not-found.component';
import { PagesComponent } from './pages.component';
import { FooterComponent } from '../static/footer/footer.component';
import { HeaderModule } from '../static/header/header.module';
import { HomeComponent } from './home/home.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ParentSignupDialogComponent } from './dialog/parent-signup-dialog/parent-signup-dialog.component';
import { MaterialModule } from '../shared/material.module';
import { DaycareSignupDialogComponent } from './dialog/daycare-signup-dialog/daycare-signup-dialog.component';

@NgModule({
  declarations: [
    DashboardComponent,
    NotFoundComponent,
    PagesComponent,
    FooterComponent,
    HomeComponent,
    ParentSignupDialogComponent,
    DaycareSignupDialogComponent,
  ],
  imports: [
    CommonModule,
    PagesRoutingModule,
    MaterialModule,
    HeaderModule,
    FormsModule,
    ReactiveFormsModule,
  ],
})
export class PagesModule {}
