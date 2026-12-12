import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { format } from 'date-fns';
import { Observable } from 'rxjs';


export interface SelectResultDateResponse {
  id: string;
  resultDate: string | null;
}

export interface NotifyResultDateResponse {
  id: string;
  resultDate: string;
  notificationCooldown: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class ResultDateInfoRequestService {
  private readonly baseUrl = 'results';
  private readonly http = inject(HttpClient);

  constructor() { }

  public selectResultDate(eventId: string, date: Date | null): Observable<SelectResultDateResponse> {
    const body = { date: date ? format(date, 'yyyy-MM-dd') : null };
    return this.http.post<SelectResultDateResponse>(
      `${this.baseUrl}/select-date/${eventId}`,
      body
    );
  }

  public notifyResultDate(eventId: string): Observable<NotifyResultDateResponse> {
    return this.http.post<NotifyResultDateResponse>(
      `${this.baseUrl}/notify/${eventId}`,
      {}
    );
  }
}
