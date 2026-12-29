import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { DaycareSignupDialogComponent } from 'src/app/pages/dialog/daycare-signup-dialog/daycare-signup-dialog.component';
import { ParentSignupDialogComponent } from 'src/app/pages/dialog/parent-signup-dialog/parent-signup-dialog.component';
import { AuthServiceService } from 'src/app/services/auth-service.service';
import { NotificationSocketService } from 'src/app/services/notification-socket-service.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css'],
})
export class HeaderComponent implements OnInit, OnDestroy {
  readonly dialog = inject(MatDialog);
  private readonly destroy$ = new Subject<void>();
  notificationCount = 0;

  constructor(
    public authService: AuthServiceService,
    private router: Router,
    private notificationSocket: NotificationSocketService,
  ) {}

  ngOnInit(): void {
    this.notificationSocket
      .notifications$()
      .pipe(takeUntil(this.destroy$))
      .subscribe((notification) => {
        if (notification.isRead !== true) {
          this.notificationCount++;
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  openParentDialog() {
    this.dialog.open(ParentSignupDialogComponent);
  }

  openDaycareDialog() {
    this.dialog.open(DaycareSignupDialogComponent);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/pages/home']);
  }
}
