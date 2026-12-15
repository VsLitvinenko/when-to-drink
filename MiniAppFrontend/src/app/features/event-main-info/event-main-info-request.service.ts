import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { UserItem } from 'src/app/shared/components';
import { DateOnly, Instant } from 'src/app/shared/helpers';


export interface EventInfo {
  id: string;
  name: string;
  starts: DateOnly;
  ends: DateOnly;
  description?: string;
  avatarUrl?: string | null;
  resultDate?: DateOnly | null;
  specifyDaysOfWeek?: boolean;
  isoDaysOfWeek?: number[];
  creator: UserItem;
  canEdit: boolean;
  isUserMember: boolean;
  notificationCooldown?: Instant | null;
}

export type EventUser = UserItem & {
  id?: string;
  username?: string;
  alreadyVoted: boolean
};

export type EventNotifyResult = {
  id: string;
  notified: number;
  notificationCooldown?: Instant | null;
};

@Injectable({
  providedIn: 'root'
})
export class EventMainInfoRequestService {
  private readonly baseUrl = 'events';
  private readonly http = inject(HttpClient);

  constructor() { }

  public getEventInfo(eventId: string): Observable<EventInfo> {
    return this.http.get<EventInfo>(`${this.baseUrl}/info/${eventId}`);
  }

  public getEventUsers(eventId: string): Observable<EventUser[]> {
    return this.http.get<EventUser[]>(`${this.baseUrl}/users/${eventId}`);
  }

  public joinEvent(eventId: string): Observable<unknown> {
    return this.http.post<unknown>(`${this.baseUrl}/join/${eventId}`, {});
  }

  public leaveEvent(eventId: string): Observable<unknown> {
    return this.http.post<unknown>(`${this.baseUrl}/leave/${eventId}`, {});
  }

  public notifyMembers(eventId: string): Observable<EventNotifyResult> {
    return this.http.post<EventNotifyResult>(`${this.baseUrl}/notify/${eventId}`, {});
  }

  public deleteEvent(eventId: string): Observable<unknown> {
    return this.http.delete(`${this.baseUrl}/${eventId}`);
  }
}
