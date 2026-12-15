import { UserItem } from 'src/app/shared/components';
import { WallTime } from 'src/app/shared/helpers';
import { VoteType } from '../../vote-calendar/models';

export interface ResultUser extends UserItem {
  voteType: VoteType;
  username?: string;
  start?: WallTime;
  end?: WallTime;
}
