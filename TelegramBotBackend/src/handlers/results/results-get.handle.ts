import { getEventById, getUserAvatarUrl, IEvent, isEventExist, IUserDb, UVoteModel } from '../../database';
import { getAuthData } from '../../middlewares';
import { Request, Response } from 'express';
import { format, startOfDay } from 'date-fns';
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
      _id: '$dates.date',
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
      const dFormat = 'yyyy-MM-dd';
      const tFormat = "yyyy-MM-dd'T'HH:mm:ss";
      const date = format(new Date(val._id), dFormat);
      const start = val.start ? format(val.start, tFormat) : undefined;
      const end = val.end ? format(val.end, tFormat) : undefined;
      const isWithMe = val.items.some((i) => i.user.tgId === tgUserId);
      const noTimeOverlap = (start && end) ? start > end : undefined;
      const users = val.items.map((item) => mapUser(item, tFormat));
      return { date, start, end, isWithMe, noTimeOverlap, users, ...countVoteTypes(val) };
    });

  const today = startOfDay(new Date());
  const actualOverlaps = dbData
    .filter((d) => new Date(d._id) >= today)
    .map((d) => d.items.length);
    
  // return result
  res.status(200).json({
    eventId: String(eventId),
    dates: convertedDates,
    actualOverlap: !!actualOverlaps.length ? Math.max(...actualOverlaps) : 0,
  });
}

/*-------------------------helpers-------------------------*/

type EInfo = Pick<IEvent, 'starts' | 'ends' | 'specifyDaysOfWeek' | 'isoDaysOfWeek'>;

type DateUser = {
  user: IUserDb;
  voteType: 'ready' | 'maybe' | 'time';
  start?: string;
  end?: string;
};

type DateUserGroup = {
  _id: string;
  start: Date | null;
  end: Date | null;
  items: DateUser[];
};

const mapUser = (item: DateUser, tFormat: string) => ({
  fullName: `${item.user.firstName} ${item.user.lastName}`,
  photoUrl: getUserAvatarUrl(item.user),
  username: item.user.username,
  voteType: item.voteType,
  start: item.start ? format(item.start, tFormat) : undefined,
  end: item.end ? format(item.end, tFormat) : undefined,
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
