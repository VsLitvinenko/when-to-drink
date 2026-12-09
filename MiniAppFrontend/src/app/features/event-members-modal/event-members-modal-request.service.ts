import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, shareReplay } from 'rxjs';
import { VoteDate } from '../vote-calendar/models';
import { VoteDateConverter } from 'src/app/shared/helpers';

export interface UserVote {
  alreadyVoted: boolean;
  dates: VoteDate[];
}

@Injectable()
export class EventMembersModalRequestService {
  private readonly baseUrl = 'votes';
  private readonly http = inject(HttpClient);

  private readonly votesMap = new Map<string, Observable<UserVote>>;

  public reset(): void {
    this.votesMap.clear();
  }

  public getUserVote(eventId: string, userId: string): Observable<UserVote> {
    const key = `${eventId}-${userId}`;

    if (!this.votesMap.has(key)) {
      const req$ = this.getUserVoteRequest(eventId, userId).pipe(shareReplay(1));
      this.votesMap.set(key, req$);
    }

    return this.votesMap.get(key)!;
  }

  private getUserVoteRequest(eventId: string, userId: string): Observable<UserVote> {
    const params = { eventId, userId };
    return this.http.get<UserVote>(`${this.baseUrl}/user`, { params }).pipe(
      map((res) => ({
        ...res,
        dates: res.dates.map((date) => VoteDateConverter.toJsDates(date)),
      }))
    );
  }
}
