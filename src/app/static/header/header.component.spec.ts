import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { BehaviorSubject, Subject } from 'rxjs';
import { AuthServiceService } from 'src/app/services/auth-service.service';
import { NotificationSocketService } from 'src/app/services/notification-socket-service.service';
import { MaterialModule } from 'src/app/shared/material.module';

import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;
  let authenticated$: BehaviorSubject<boolean>;
  let notifications$: Subject<any>;

  beforeEach(async () => {
    authenticated$ = new BehaviorSubject<boolean>(true);
    notifications$ = new Subject<any>();
    const authService = {
      authenticated$,
      profile$: new BehaviorSubject({
        givenName: 'Alex',
        familyName: 'Smith',
        role: 'PARENT',
      }),
      logout: jasmine.createSpy('logout'),
    };

    await TestBed.configureTestingModule({
      imports: [CommonModule, MaterialModule, NoopAnimationsModule],
      declarations: [HeaderComponent],
      providers: [
        { provide: AuthServiceService, useValue: authService },
        { provide: MatDialog, useValue: jasmine.createSpyObj('MatDialog', ['open']) },
        { provide: Router, useValue: jasmine.createSpyObj('Router', ['navigate']) },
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

  it('hides the notification icon when the user is logged out', () => {
    authenticated$.next(false);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.notification-icon'),
    ).toBeNull();
    expect(fixture.nativeElement.querySelector('.brand')).toBeTruthy();
  });
});
