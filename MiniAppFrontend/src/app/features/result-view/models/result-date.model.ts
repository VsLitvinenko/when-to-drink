import { VoteDate } from '../../vote-calendar/models';
import { ResultUser } from './result-user.model';

export interface ResultDate extends VoteDate {
  isWithMe: boolean;
  users: ResultUser[];

  countReady: number;
  countMaybe: number;
  countTime: number;

  noTimeOverlap?: boolean;
}
