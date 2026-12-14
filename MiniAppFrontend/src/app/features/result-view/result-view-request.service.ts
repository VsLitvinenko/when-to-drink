import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ResultInfo } from './models';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ResultViewRequestService {
  private readonly baseUrl = 'results';
  private readonly http = inject(HttpClient);

  constructor() { }

  public getEventResults(eventId: string): Observable<ResultInfo> {
    const params = { eventId };
    return this.http.get<ResultInfo>(this.baseUrl, { params });
  }
}
