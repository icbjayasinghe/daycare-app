import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { Observable, Subject, map, takeUntil, switchMap } from 'rxjs';
import {
  NotificationDto,
  RecipientType,
} from 'src/app/models/notification.model';
import { DaycareSignupDialogComponent } from 'src/app/pages/dialog/daycare-signup-dialog/daycare-signup-dialog.component';
import { ParentSignupDialogComponent } from 'src/app/pages/dialog/parent-signup-dialog/parent-signup-dialog.component';
import {
  AccountProfile,
  AuthServiceService,
} from 'src/app/services/auth-service.service';
import { DaycareService } from 'src/app/services/daycare.service';
import { NotificationService } from 'src/app/services/notification.service';
import { NotificationSocketService } from 'src/app/services/notification-socket-service.service';
import { ParentService } from 'src/app/services/parent.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css'],
})
export class HeaderComponent implements OnInit, OnDestroy {
  readonly dialog = inject(MatDialog);
  private readonly destroy$ = new Subject<void>();
  private accountProfile: AccountProfile | null = null;
  private socketNotifications: NotificationDto[] = [];
  notifications: NotificationDto[] = [];
  notificationCount = 0;
  notificationsOpen = false;
  notificationLoading = false;
  notificationError = '';

  constructor(
    public authService: AuthServiceService,
    private router: Router,
    private notificationSocket: NotificationSocketService,
    private notificationService: NotificationService,
    private parentService: ParentService,
    private daycareService: DaycareService,
  ) {}

  ngOnInit(): void {
    this.authService.profile$
      .pipe(takeUntil(this.destroy$))
      .subscribe((profile) => (this.accountProfile = profile));

    this.notificationSocket
      .notifications$()
      .pipe(takeUntil(this.destroy$))
      .subscribe((notification) => {
        this.socketNotifications = this.mergeUniqueNotifications([
          notification,
          ...this.socketNotifications,
        ]).slice(0, 5);
        this.notifications = this.mergeUniqueNotifications([
          notification,
          ...this.notifications,
        ]).slice(0, 5);
        this.updateNotificationCount();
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

  toggleNotifications(event: MouseEvent): void {
    event.stopPropagation();
    this.notificationsOpen = !this.notificationsOpen;
    if (this.notificationsOpen) {
      this.loadNotifications();
    }
  }

  closeNotifications(): void {
    this.notificationsOpen = false;
  }

  openNotification(notification: NotificationDto): void {
    this.closeNotifications();
    if (notification.id !== undefined && notification.isRead !== true) {
      this.notificationService
        .markNotificationAsRead(notification.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (updatedNotification) => {
            this.setNotificationRead(notification.id!, updatedNotification);
            this.navigateForNotification(notification);
          },
          error: () => this.navigateForNotification(notification),
        });
      return;
    }

    this.navigateForNotification(notification);
  }

  private navigateForNotification(notification: NotificationDto): void {
    if (notification.notificationType === 'APPLICATION') {
      if (notification.recipientType === 'PARENT') {
        this.router.navigate(['/pages/parent/applications'], {
          queryParams: {
            tab: 'responses',
            enrollmentId: notification.referenceId ?? undefined,
          },
        });
        return;
      }

      this.router.navigate(['/pages/daycare/waiting-list']);
      return;
    }

    const homeRoute = this.authService.getRoleHomeRoute();
    if (homeRoute) {
      this.router.navigate([homeRoute]);
    }
  }

  private setNotificationRead(
    notificationId: number,
    updatedNotification: NotificationDto,
  ): void {
    const markRead = (notification: NotificationDto): NotificationDto =>
      notification.id === notificationId
        ? { ...notification, ...updatedNotification, isRead: true }
        : notification;
    this.notifications = this.notifications.map(markRead);
    this.socketNotifications = this.socketNotifications.map(markRead);
    this.updateNotificationCount();
  }

  private loadNotifications(): void {
    const email = localStorage.getItem('userEmail');
    const profile = this.accountProfile;
    if (!email || !profile) {
      this.notificationError = 'Unable to identify the signed-in account.';
      return;
    }

    let recipient$: Observable<{
      id: number | undefined;
      type: RecipientType;
    }>;
    if (profile.role === 'PARENT') {
      recipient$ = this.parentService.getMyParent(email).pipe(
        map((parent) => ({
          id: this.toRecipientId(parent.id),
          type: 'PARENT',
        })),
      );
    } else if (profile.role === 'PROVIDER') {
      recipient$ = this.daycareService.getMyDaycare(email).pipe(
        map((daycare) => ({
          id: this.toRecipientId(daycare.id),
          type: 'DAYCARE',
        })),
      );
    } else {
      recipient$ = new Observable((subscriber) => {
        subscriber.next({ id: profile.id, type: 'STAFF' });
        subscriber.complete();
      });
    }

    this.notificationLoading = true;
    this.notificationError = '';
    recipient$
      .pipe(
        switchMap(({ id, type }) => {
          if (id === undefined) {
            throw new Error(
              'The signed-in account has no numeric recipient ID.',
            );
          }
          return this.notificationService.getMyNotifications(id, type, 5);
        }),
        takeUntil(this.destroy$),
      )
      .subscribe({
        next: (notifications) => {
          this.notifications = this.mergeUniqueNotifications([
            ...this.socketNotifications,
            ...notifications,
          ]).slice(0, 5);
          this.updateNotificationCount();
          this.notificationLoading = false;
        },
        error: () => {
          this.notificationError = 'Unable to load notifications.';
          this.notificationLoading = false;
        },
      });
  }

  private toRecipientId(id: number | string | undefined): number | undefined {
    const parsedId = typeof id === 'string' ? Number(id) : id;
    return typeof parsedId === 'number' &&
      Number.isSafeInteger(parsedId) &&
      parsedId > 0
      ? parsedId
      : undefined;
  }

  private mergeUniqueNotifications(
    notifications: NotificationDto[],
  ): NotificationDto[] {
    return notifications.filter(
      (notification, index, all) =>
        notification.id === undefined ||
        all.findIndex((candidate) => candidate.id === notification.id) ===
          index,
    );
  }

  private updateNotificationCount(): void {
    this.notificationCount = this.notifications.filter(
      (notification) => notification.isRead !== true,
    ).length;
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/pages/home']);
  }
}
