import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { switchMap } from 'rxjs';
import { ChildPaymentEnrollmentsDto } from 'src/app/models/child-payment-enrolment.model';
import { DayCareEnrollmentDto, EnrollmentStatus } from 'src/app/models/enrollment.model';
import { FeePlanDto } from 'src/app/models/fee-plan.model';
import { DaycareService } from 'src/app/services/daycare.service';
import { EnrollmentService } from 'src/app/services/enrollment.service';
import { PaymentService } from 'src/app/services/payment.service';

export interface AddPaymentEnrollmentDialogData {
  enrollment: DayCareEnrollmentDto;
  daycareEmail: string;
}

@Component({
  selector: 'app-add-payment-enrollment',
  templateUrl: './add-payment-enrollment.component.html',
  styleUrls: ['./add-payment-enrollment.component.css'],
})
export class AddPaymentEnrollmentComponent implements OnInit {
  readonly form: FormGroup;
  readonly childName: string;
  feePlans: FeePlanDto[] = [];
  loading = true;
  saving = false;
  errorMessage = '';
  private daycareId?: number;
  private childId?: number;

  constructor(
    formBuilder: FormBuilder,
    private readonly dialogRef: MatDialogRef<AddPaymentEnrollmentComponent>,
    private readonly daycareService: DaycareService,
    private readonly paymentService: PaymentService,
    private readonly enrollmentService: EnrollmentService,
    @Inject(MAT_DIALOG_DATA)
    private readonly data: AddPaymentEnrollmentDialogData,
  ) {
    this.childName = [
      data.enrollment.child?.firstName,
      data.enrollment.child?.lastName,
    ]
      .filter(Boolean)
      .join(' ');
    this.form = formBuilder.nonNullable.group({
      feePlanId: [0, [Validators.required, Validators.min(1)]],
      enrollmentDate: [this.getToday(), Validators.required],
      notes: [''],
    });
  }

  ngOnInit(): void {
    const childId = Number(this.data.enrollment.child?.id);
    if (
      !this.data.daycareEmail ||
      !Number.isSafeInteger(childId) ||
      childId <= 0
    ) {
      this.loading = false;
      this.errorMessage = 'Unable to identify the daycare or child.';
      return;
    }
    this.childId = childId;

    this.daycareService
      .getMyDaycare(this.data.daycareEmail)
      .pipe(
        switchMap((daycare) => {
          const daycareId = Number(daycare.id);
          if (!Number.isSafeInteger(daycareId) || daycareId <= 0) {
            throw new Error('The signed-in daycare has no valid ID.');
          }
          this.daycareId = daycareId;
          return this.paymentService.getMyFeePlans(daycareId, true);
        }),
      )
      .subscribe({
        next: (feePlans) => {
          this.feePlans = feePlans.filter(
            (feePlan) =>
              feePlan.id !== undefined &&
              feePlan.id !== null &&
              Number.isSafeInteger(feePlan.id) &&
              feePlan.id > 0,
          );
          this.loading = false;
        },
        error: () => {
          this.loading = false;
          this.errorMessage =
            'Unable to load active fee plans. Please try again.';
        },
      });
  }

  save(): void {
    if (this.form.invalid || this.saving || this.loading) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.childId === undefined || this.daycareId === undefined) {
      this.errorMessage = 'Unable to identify the daycare or child.';
      return;
    }

    const value = this.form.getRawValue();
    const paymentEnrollment: ChildPaymentEnrollmentsDto = {
      childId: this.childId,
      daycareId: this.daycareId,
      feePlanId: value.feePlanId,
      enrollmentDate: value.enrollmentDate,
      status: EnrollmentStatus.ACTIVE,
      notes: value.notes.trim() || undefined,
    };

    this.saving = true;
    this.errorMessage = '';
    this.enrollmentService.enrollPayment(paymentEnrollment).subscribe({
      next: () => this.dialogRef.close(true),
      error: () => {
        this.saving = false;
        this.errorMessage =
          'Unable to enroll the child in this fee plan. Please try again.';
      },
    });
  }

  close(): void {
    this.dialogRef.close(false);
  }

  private getToday(): string {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${today.getFullYear()}-${month}-${day}`;
  }
}
