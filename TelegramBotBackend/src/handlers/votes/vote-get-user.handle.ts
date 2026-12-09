import { getVoteById, getUserById, isEventExist, isVoteExist, IVoteDb } from '../../database';
import { Request, Response } from 'express';
import { format } from 'date-fns';
import mongoose from 'mongoose';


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
  if (!mongoose.isValidObjectId(req.query.eventId)) {
    res.status(400);
    throw new Error('Invalid event id');
  } else if (!mongoose.isValidObjectId(req.query.userId)) {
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
  const dFormat = 'yyyy-MM-dd';
  const tFormat = "yyyy-MM-dd'T'HH:mm:ss";
  const dates = vote!.dates
    .sort((a, b) =>
      new Date(a.date).getTime() -
      new Date(b.date).getTime()
    )
    .map((d) => ({
      date: format(d.date, dFormat),
      voteType: d.voteType,
      start: d.start ? format(d.start, tFormat) : undefined,
      end: d.end ? format(d.end, tFormat) : undefined,
    }));

  res.status(200).json({ dates, alreadyVoted: true });
}


/*-------------------------helpers-------------------------*/

type VDates = Pick<IVoteDb, 'dates'>;
