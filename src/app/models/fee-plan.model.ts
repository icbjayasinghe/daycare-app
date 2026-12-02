export enum FeePlanType {
  HOURLY = 'HOURLY',
  MONTHLY = 'MONTHLY',
}

export class FeePlanDto {
  id?: number | null;
  daycareId!: number;
  name!: string;
  description?: string | null;
  amount!: number;
  hoursPerDay!: number;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  active = true;
  createdAt?: string | null;
  updatedAt?: string | null;
  feePlanType!: FeePlanType;
}
