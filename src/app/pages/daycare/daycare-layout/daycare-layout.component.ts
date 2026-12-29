import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { NotificationDto } from 'src/app/models/notification.model';
import { NotificationSocketService } from 'src/app/services/notification-socket-service.service';

@Component({
  selector: 'app-daycare-layout',
  templateUrl: './daycare-layout.component.html',
  styleUrls: ['./daycare-layout.component.css'],
})
export class DaycareLayoutComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  notifications: NotificationDto[] = [];
  sidebarOpen = typeof window !== 'undefined' ? window.innerWidth >= 768 : true;

  constructor(private socket: NotificationSocketService) {}

  ngOnInit(): void {
    this.socket
      .notifications$()
      .pipe(takeUntil(this.destroy$))
      .subscribe((n) => (this.notifications = [n, ...this.notifications]));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('window:resize')
  onResize(): void {
    this.sidebarOpen = window.innerWidth >= 768;
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
  }

  closeSidebarOnMobile(): void {
    if (window.innerWidth < 768) {
      this.sidebarOpen = false;
    }
  }
}
