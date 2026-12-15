import { getEventById, getUserAvatarUrl, IEventDb, isEventExist, IUserDb, UVoteModel } from '../../database';
import { DateOnly, toDateOnly, toWallTime, WallTime } from '../../utils/date';
import { getAuthData } from '../../middlewares';
import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';


/*-------------------------types-------------------------*/

type ReqQuery = {
  eventId: string;
}
type ReqRes = {
  eventId: string;
  actualOverlap: number;
  dates: Array<{
    date: string;
    isWithMe: boolean;
    start?: string;
    end?: string;
    noTimeOverlap?: boolean;
    countReady: number;
    countMaybe: number;
    countTime: number;
    users: Array<{
      fullName: string;
      photoUrl?: string;
      username?: string;
      voteType: string;
      start?: string;
      end?: string;
    }>;
  }>;
}

/*-------------------------request-------------------------*/

export async function resultGetHandle(
  req: Request<{}, ReqRes, {}, ReqQuery>,
  res: Response<ReqRes>
) {
  if (!isValidObjectId(req.query.eventId)) {
    res.status(400);
    throw new Error('Invalid event id');
  }
  const eventId = await isEventExist(req.query.eventId);
  if (!eventId) {
    res.status(404);
    throw new Error('Cannot find event with this id');
  }

  // get event start & end dates
  const eInfo = await getEventById(eventId).select([
    'specifyDaysOfWeek',
    'isoDaysOfWeek',
    'starts',
    'ends',
  ]) as EInfo;
  // handle days of week params to secure previously created events
  const specifyDaysOfWeek = !!(eInfo.specifyDaysOfWeek && eInfo.isoDaysOfWeek?.length);
  const daysOfWeek = eInfo.isoDaysOfWeek ?? [];
  // get and group data from db
  const dbData = await UVoteModel
    .aggregate<DateUserGroup>()
    .match({ event: eventId })
    .unwind('$dates')
    .match({
      'dates.date': {
        $gte: eInfo.starts,
        $lte: eInfo.ends,
      },
      $expr: specifyDaysOfWeek
        ? { $in: [{ $isoDayOfWeek: "$dates.date" }, daysOfWeek] }
        : { },
    })
    .lookup({
      from: 'users',
      localField: 'user',
      foreignField: '_id',
      as: 'user',
    })
    .unwind('$user')
    .group({
      _id: {
        $dateToString: {
          format: '%Y-%m-%d',
          date: '$dates.date',
          timezone: 'UTC'
        },
      },
      start: { $max: '$dates.start' },
      end: { $min: '$dates.end' },
      items: {
        $push: {
          voteType: '$dates.voteType',
          start: '$dates.start',
          end: '$dates.end',
          user: '$user',
        }
      }}
    )
    .sort('_id');

  // get auth data
  const tgUserId = getAuthData(res).user?.id;
  // convert result fields
  const convertedDates = dbData
    .map((val) => {
      const date: DateOnly = val._id;
      const start: WallTime | undefined = val.start ? toWallTime(val.start) : undefined;
      const end: WallTime | undefined = val.end ? toWallTime(val.end) : undefined;
      const isWithMe = val.items.some((i) => i.user.tgId === tgUserId);
      const noTimeOverlap = (start && end) ? start > end : undefined;
      const users = val.items.map((item) => mapUser(item));
      return { date, start, end, isWithMe, noTimeOverlap, users, ...countVoteTypes(val) };
    });

  const today = toDateOnly(new Date());
  const actualOverlaps = dbData
    .filter((d) => d._id >= today)
    .map((d) => d.items.length);
    
  // return result
  res.status(200).json({
    eventId: String(eventId),
    dates: convertedDates,
    actualOverlap: !!actualOverlaps.length ? Math.max(...actualOverlaps) : 0,
  });
}

/*-------------------------helpers-------------------------*/

type EInfo = Pick<IEventDb, 'starts' | 'ends' | 'specifyDaysOfWeek' | 'isoDaysOfWeek'>;

type DateUser = {
  user: IUserDb;
  voteType: 'ready' | 'maybe' | 'time';
  start?: Date | null;
  end?: Date | null;
};

type DateUserGroup = {
  _id: DateOnly;
  start: Date | null;
  end: Date | null;
  items: DateUser[];
};

const mapUser = (item: DateUser) => ({
  fullName: `${item.user.firstName} ${item.user.lastName}`,
  photoUrl: getUserAvatarUrl(item.user),
  username: item.user.username,
  voteType: item.voteType,
  start: item.start ? toWallTime(item.start) : undefined,
  end: item.end ? toWallTime(item.end) : undefined,
});

const countVoteTypes = (group: DateUserGroup) => {
  let countReady = 0;
  let countMaybe = 0;
  let countTime = 0;

  group.items.forEach((i) => {
    switch (i.voteType) {
      case 'ready':
        countReady++;
        break;
      case 'maybe':
        countMaybe++;
        break;
      case 'time':
        countTime++;
        break;
    }
  });

  return { countReady, countMaybe, countTime };
};
