import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { VoteDate } from './models';


export interface EventVote {
  alreadyVoted: boolean;
  dates: VoteDate[];
}

@Injectable({
  providedIn: 'root'
})
export class VoteCalendarRequestService {
  private readonly baseUrl = 'votes';
  private readonly http = inject(HttpClient);

  constructor() { }

  public getEventVote(eventId: string): Observable<EventVote> {
    const params = { eventId };
    return this.http.get<EventVote>(this.baseUrl, { params });
  }

  public updateEventVote(eventId: string, dates: VoteDate[]): Observable<EventVote> {
    const body = { dates };
    const params = { eventId };
    return this.http.post<EventVote>(this.baseUrl, body, { params });
  }
}
