import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { AuthServiceService } from 'src/app/services/auth-service.service';
import { DaycareService } from 'src/app/services/daycare.service';
import { NotificationService } from 'src/app/services/notification.service';
import { NotificationSocketService } from 'src/app/services/notification-socket-service.service';
import { ParentService } from 'src/app/services/parent.service';
import { MaterialModule } from 'src/app/shared/material.module';

import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;
  let authenticated$: BehaviorSubject<boolean>;
  let notifications$: Subject<any>;
  let notificationService: jasmine.SpyObj<NotificationService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    authenticated$ = new BehaviorSubject<boolean>(true);
    notifications$ = new Subject<any>();
    localStorage.setItem('userEmail', 'parent@example.com');
    notificationService = jasmine.createSpyObj('NotificationService', [
      'getMyNotifications',
      'markNotificationAsRead',
    ]);
    notificationService.getMyNotifications.and.returnValue(of([]));
    notificationService.markNotificationAsRead.and.callFake((id: number) =>
      of({ id, isRead: true }),
    );
    router = jasmine.createSpyObj('Router', ['navigate']);
    const authService = {
      authenticated$,
      profile$: new BehaviorSubject({
        givenName: 'Alex',
        familyName: 'Smith',
        role: 'PARENT',
      }),
      logout: jasmine.createSpy('logout'),
      getRoleHomeRoute: () => '/pages/parent/dashboard',
    };

    await TestBed.configureTestingModule({
      imports: [CommonModule, MaterialModule, NoopAnimationsModule],
      declarations: [HeaderComponent],
      providers: [
        { provide: AuthServiceService, useValue: authService },
        { provide: NotificationService, useValue: notificationService },
        {
          provide: ParentService,
          useValue: { getMyParent: () => of({ id: 12 }) },
        },
        {
          provide: DaycareService,
          useValue: { getMyDaycare: () => of({ id: 24 }) },
        },
        {
          provide: MatDialog,
          useValue: jasmine.createSpyObj('MatDialog', ['open']),
        },
        { provide: Router, useValue: router },
        {
          provide: NotificationSocketService,
          useValue: {
            notifications$: () => notifications$.asObservable(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the notification icon when the user is logged in', () => {
    expect(
      fixture.nativeElement.querySelector('.notification-icon'),
    ).toBeTruthy();
  });

  it('hides the SkyHigh logo when the user is logged in', () => {
    expect(fixture.nativeElement.querySelector('.brand')).toBeNull();
  });

  it('shows an unread notification count over the notification icon', () => {
    notifications$.next({ isRead: false });
    notifications$.next({ isRead: false });
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.notification-count');
    expect(badge).toBeTruthy();
    expect(badge.textContent.trim()).toBe('2');
  });

  it('loads five notifications for the signed-in recipient when opened', () => {
    const trigger = fixture.nativeElement.querySelector(
      '.notification-trigger',
    ) as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    expect(notificationService.getMyNotifications).toHaveBeenCalledWith(
      12,
      'PARENT',
      5,
    );
    expect(
      fixture.nativeElement.querySelector('.notification-panel'),
    ).toBeTruthy();
  });

  it('shows socket notifications at the top and emphasizes unread items', () => {
    const trigger = fixture.nativeElement.querySelector(
      '.notification-trigger',
    ) as HTMLButtonElement;
    trigger.click();
    notifications$.next({
      id: 7,
      title: 'New update',
      message: 'A new message arrived.',
      isRead: false,
    });
    fixture.detectChanges();

    const item = fixture.nativeElement.querySelector('.notification-item');
    expect(item.classList.contains('unread')).toBeTrue();
    expect(item.querySelector('.unread-indicator')).toBeTruthy();
    expect(item.textContent).toContain('New update');
  });

  it('marks an unread notification read before navigating home', () => {
    notificationService.getMyNotifications.and.returnValue(
      of([{ id: 8, title: 'Application update', isRead: false }]),
    );
    const trigger = fixture.nativeElement.querySelector(
      '.notification-trigger',
    ) as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    const item = fixture.nativeElement.querySelector(
      '.notification-item',
    ) as HTMLButtonElement;
    item.click();
    fixture.detectChanges();

    expect(notificationService.markNotificationAsRead).toHaveBeenCalledWith(8);
    expect(router.navigate).toHaveBeenCalledWith(['/pages/parent/dashboard']);
    expect(
      fixture.nativeElement.querySelector('.notification-panel'),
    ).toBeNull();
    expect(component.notifications[0].isRead).toBeTrue();
    expect(component.notificationCount).toBe(0);
  });

  it('navigates daycare application notifications to the pending wait-list view', () => {
    notificationService.getMyNotifications.and.returnValue(
      of([
        {
          id: 9,
          title: 'New application',
          notificationType: 'APPLICATION',
          recipientType: 'DAYCARE',
          isRead: true,
        },
      ]),
    );
    const trigger = fixture.nativeElement.querySelector(
      '.notification-trigger',
    ) as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    const item = fixture.nativeElement.querySelector(
      '.notification-item',
    ) as HTMLButtonElement;
    item.click();

    expect(router.navigate).toHaveBeenCalledWith([
      '/pages/daycare/waiting-list',
    ]);
  });

  it('routes parent application notifications to response details', () => {
    notificationService.getMyNotifications.and.returnValue(
      of([
        {
          id: 10,
          title: 'Enrollment response',
          notificationType: 'APPLICATION',
          recipientType: 'PARENT',
          referenceId: 3,
          isRead: true,
        },
      ]),
    );
    const trigger = fixture.nativeElement.querySelector(
      '.notification-trigger',
    ) as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    const item = fixture.nativeElement.querySelector(
      '.notification-item',
    ) as HTMLButtonElement;
    item.click();

    expect(router.navigate).toHaveBeenCalledWith(
      ['/pages/parent/applications'],
      { queryParams: { tab: 'responses', enrollmentId: 3 } },
    );
  });

  it('hides the notification icon when the user is logged out', () => {
    authenticated$.next(false);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.notification-icon'),
    ).toBeNull();
    expect(fixture.nativeElement.querySelector('.brand')).toBeTruthy();
  });
});
