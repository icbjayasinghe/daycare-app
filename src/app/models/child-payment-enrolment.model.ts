import { EnrollmentStatus } from './enrollment.model';

export interface ChildPaymentEnrollmentsDto {
  id?: number;
  childId?: number;
  daycareId?: number;
  feePlanId?: number;
  enrollmentDate?: string;
  withdrawalDate?: string | null;
  status?: EnrollmentStatus;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}