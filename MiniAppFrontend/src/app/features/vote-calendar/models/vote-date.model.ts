import { DateOnly, WallTime } from 'src/app/shared/helpers';

export enum VoteType {
  Ready = 'ready',
  Maybe = 'maybe',
  Time = 'time',
}

export interface VoteDate {
  date: DateOnly;
  voteType: VoteType;
  start?: WallTime;
  end?: WallTime;
}
