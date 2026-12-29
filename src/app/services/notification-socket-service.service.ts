import { Injectable } from '@angular/core';
import { RxStomp } from '@stomp/rx-stomp';
import { map } from 'rxjs';
import { environment } from 'src/environments/environment';
import { NotificationDto } from '../models/notification.model';

@Injectable({
  providedIn: 'root',
})
export class NotificationSocketService {
  private readonly rxStomp = new RxStomp();

  connect(getToken: () => string | Promise<string>): void {
    if (this.rxStomp.active) {
      return;
    }

    const brokerUrl = new URL('/api/ws', environment.baseUrl);
    brokerUrl.protocol = brokerUrl.protocol === 'https:' ? 'wss:' : 'ws:';
    this.rxStomp.configure({
      brokerURL: brokerUrl.toString(),
      reconnectDelay: 5000,
      beforeConnect: async (client) => {
        client.configure({
          connectHeaders: { Authorization: `Bearer ${await getToken()}` },
        });
      },
    });
    this.rxStomp.activate();
  }

  notifications$() {
    return this.rxStomp.watch('/user/queue/notifications').pipe(
      map((m) => {
        return JSON.parse(m.body) as NotificationDto;
      }),
    );
  }

  disconnect() {
    return this.rxStomp.deactivate();
  }
}
