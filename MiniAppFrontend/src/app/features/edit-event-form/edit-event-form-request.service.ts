import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { UserItem } from 'src/app/shared/components';
import { DateOnly } from 'src/app/shared/helpers';
import { Observable } from 'rxjs';


export interface EventInfo {
  id: string;
  name: string;
  starts: DateOnly;
  ends: DateOnly;
  description: string;
  avatarUrl: string | null;
  specifyDaysOfWeek: boolean;
  isoDaysOfWeek: number[];
  creator: UserItem;
  canEdit: boolean;
}

export type EventBody = Omit<EventInfo, 'id' | 'users' | 'creator' | 'avatarUrl' | 'canEdit'>;

export interface EventAvatarResponse {
  id: string;
  avatarUrl?: string;
}

@Injectable({
  providedIn: 'root'
})
export class EdiEventFormRequestService {
  private readonly baseUrl = 'events';
  private readonly http = inject(HttpClient);

  constructor() { }

  public getEventInfo(eventId: string): Observable<EventInfo> {
    return this.http.get<EventInfo>(`${this.baseUrl}/info/${eventId}`);
  }

  public createEvent(body: EventBody): Observable<EventInfo> {
    return this.http.post<any>(this.baseUrl, body);
  }

  public updateEvent(eventId: string, body: EventBody): Observable<EventInfo> {
    return this.http.patch<any>(`${this.baseUrl}/${eventId}`, body);
  }

  public uploadEventAvatar(eventId: string, file: File): Observable<EventAvatarResponse> {
    const formData = new FormData();
    formData.append('avatar', file);
    return this.http.post<EventAvatarResponse>(`${this.baseUrl}/${eventId}/avatar`, formData);
  }

  public deleteEventAvatar(eventId: string): Observable<EventAvatarResponse> {
    return this.http.delete<EventAvatarResponse>(`${this.baseUrl}/${eventId}/avatar`);
  }
}
