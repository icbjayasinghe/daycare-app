import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { DayCareEnrollmentDto, EnrollmentStatus } from 'src/app/models/enrollment.model';
import { FeePlanType } from 'src/app/models/fee-plan.model';
import { DaycareService } from 'src/app/services/daycare.service';
import { EnrollmentService } from 'src/app/services/enrollment.service';
import { PaymentService } from 'src/app/services/payment.service';
import { MaterialModule } from 'src/app/shared/material.module';

import { AddPaymentEnrollmentComponent } from './add-payment-enrollment.component';

describe('AddPaymentEnrollmentComponent', () => {
  let component: AddPaymentEnrollmentComponent;
  let fixture: ComponentFixture<AddPaymentEnrollmentComponent>;
  let dialogRef: jasmine.SpyObj<MatDialogRef<AddPaymentEnrollmentComponent>>;
  let daycareService: jasmine.SpyObj<DaycareService>;
  let paymentService: jasmine.SpyObj<PaymentService>;
  let enrollmentService: jasmine.SpyObj<EnrollmentService>;
  const enrollment: DayCareEnrollmentDto = {
    id: 1,
    child: {
      id: 8,
      firstName: 'Jamie',
      lastName: 'Lee',
      dob: '2020-06-12',
      sex: 'FEMALE',
    },
    status: EnrollmentStatus.COMPLETED,
  };

  beforeEach(async () => {
    dialogRef =
      jasmine.createSpyObj<MatDialogRef<AddPaymentEnrollmentComponent>>(
        'MatDialogRef',
        ['close'],
      );
    daycareService = jasmine.createSpyObj<DaycareService>('DaycareService', [
      'getMyDaycare',
    ]);
    paymentService = jasmine.createSpyObj<PaymentService>('PaymentService', [
      'getMyFeePlans',
    ]);
    enrollmentService = jasmine.createSpyObj<EnrollmentService>(
      'EnrollmentService',
      ['enrollPayment'],
    );
    daycareService.getMyDaycare.and.returnValue(
      of({
        id: 42,
        name: 'Test daycare',
        telephone: '555-0100',
        owners: [],
        address: {
          apartment: '',
          address: '',
          city: '',
          state: '',
          postalCode: '',
          country: '',
        },
      }),
    );
    paymentService.getMyFeePlans.and.returnValue(
      of([
        {
          id: 7,
          daycareId: 42,
          name: 'Full-time care',
          amount: 900,
          hoursPerDay: 8,
          feePlanType: FeePlanType.MONTHLY,
          active: true,
        },
      ]),
    );
    enrollmentService.enrollPayment.and.returnValue(
      of({ childId: 8 }),
    );

    await TestBed.configureTestingModule({
      declarations: [AddPaymentEnrollmentComponent],
      imports: [ReactiveFormsModule, MaterialModule],
      providers: [
        { provide: MatDialogRef, useValue: dialogRef },
        {
          provide: MAT_DIALOG_DATA,
          useValue: { enrollment, daycareEmail: 'daycare@example.com' },
        },
        { provide: DaycareService, useValue: daycareService },
        { provide: PaymentService, useValue: paymentService },
        { provide: EnrollmentService, useValue: enrollmentService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AddPaymentEnrollmentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads active fee plans for the signed-in daycare', () => {
    expect(daycareService.getMyDaycare).toHaveBeenCalledWith(
      'daycare@example.com',
    );
    expect(paymentService.getMyFeePlans).toHaveBeenCalledWith(42, true);
    expect(fixture.nativeElement.textContent).toContain('Full-time care');
  });

  it('submits the selected fee plan for the child', () => {
    component.form.setValue({
      feePlanId: 7,
      enrollmentDate: '2026-12-02',
      notes: 'Starting next month',
    });

    component.save();

    expect(enrollmentService.enrollPayment).toHaveBeenCalledWith({
      childId: 8,
      daycareId: 42,
      feePlanId: 7,
      enrollmentDate: '2026-12-02',
      status: EnrollmentStatus.ACTIVE,
      notes: 'Starting next month',
    });
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });
});
