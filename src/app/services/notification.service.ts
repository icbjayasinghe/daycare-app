import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { NotificationDto, RecipientType } from '../models/notification.model';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  constructor(private http: HttpClient) {}

  getMyNotifications(
    recipientId: number,
    recipientType: RecipientType,
    size: number,
  ): Observable<NotificationDto[]> {
    return this.http.get<NotificationDto[]>(
      `${environment.baseUrl}/api/notifications?recipientId=${recipientId}&recipientType=${recipientType}&size=${size}`,
    );
  }

  markNotificationAsRead(notificationId: number): Observable<NotificationDto> {
    return this.http.patch<NotificationDto>(
      `${environment.baseUrl}/api/notifications/${notificationId}/read`,
      {},
    );
  }
}
