import { DateOnly, Instant } from 'src/app/shared/helpers';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';


export interface SelectResultDateResponse {
  id: string;
  resultDate: DateOnly | null;
}

export interface NotifyResultDateResponse {
  id: string;
  resultDate: DateOnly;
  notificationCooldown: Instant | null;
}

@Injectable({
  providedIn: 'root'
})
export class ResultDateInfoRequestService {
  private readonly baseUrl = 'results';
  private readonly http = inject(HttpClient);

  constructor() { }

  public selectResultDate(eventId: string, date: DateOnly | null): Observable<SelectResultDateResponse> {
    const body = { date };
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
