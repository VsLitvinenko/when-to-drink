import { ResultDate } from './result-date.model';

export interface ResultInfo {
  eventId: string;
  actualOverlap: number;
  dates: ResultDate[];
}
