export type RecipientType = 'PARENT' | 'DAYCARE' | 'STAFF';

export type NotificationType = string;

export interface NotificationDto {
  id?: number;
  recipientId?: number;
  recipientType?: RecipientType;
  title?: string;
  message?: string;
  notificationType?: NotificationType;
  referenceType?: string | null;
  referenceId?: number | null;
  isRead?: boolean;
  readAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}