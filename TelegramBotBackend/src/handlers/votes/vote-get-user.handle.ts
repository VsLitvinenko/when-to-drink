import { getVoteById, getUserById, isEventExist, isVoteExist, IVoteDb } from '../../database';
import { toDateOnly, toWallTime } from '../../utils/date';
import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';


/*-------------------------types-------------------------*/

type ReqQuery = {
  eventId: string;
  userId: string;
}

type ReqRes = {
  alreadyVoted: boolean;
  dates: Array<{
    date: string;
    voteType: string;
    start?: string;
    end?: string;
  }>;
};

/*-------------------------request-------------------------*/

export async function voteGetUserHandle(
  req: Request<{}, ReqRes, {}, ReqQuery>,
  res: Response<ReqRes>
) {
  if (!isValidObjectId(req.query.eventId)) {
    res.status(400);
    throw new Error('Invalid event id');
  } else if (!isValidObjectId(req.query.userId)) {
    res.status(400);
    throw new Error('Invalid user id');
  }
  const eventId = await isEventExist(req.query.eventId);
  if (!eventId) {
    res.status(404);
    throw new Error('Cannot find event with this id');
  }
  const userId = await getUserById(req.query.userId).select<{ _id: any }>('_id');
  if (!userId) {
    res.status(404);
    throw new Error('Cannot find user with this id');
  }
  const voteId = await isVoteExist(userId, eventId);
  if (!voteId) {
    // user has not voted yet
    res.status(200).json({ dates: [], alreadyVoted: false });
    return;
  }

  const vote = await getVoteById(voteId).select<VDates>('dates');
  // convert dates
  const dates = vote!.dates
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map((d) => ({
      date: toDateOnly(d.date),
      voteType: d.voteType,
      start: d.start ? toWallTime(d.start) : undefined,
      end: d.end ? toWallTime(d.end) : undefined,
    }));

  res.status(200).json({ dates, alreadyVoted: true });
}


/*-------------------------helpers-------------------------*/

type VDates = Pick<IVoteDb, 'dates'>;
