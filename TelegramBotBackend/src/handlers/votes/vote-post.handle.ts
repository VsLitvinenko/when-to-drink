import { createVote, getVoteById, isEventExist, isVoteExist, updateVote } from '../../database';
import { getDbUserId } from '../../middlewares';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';
import { isValidObjectId } from 'mongoose';
import { format } from 'date-fns';


/*-------------------------types-------------------------*/

type ReqQuery = {
  eventId: string;
}

type ReqBody = {
  dates: Array<{
    date: string;
    voteType: string;
    start?: string;
    end?: string;
  }>;
};

type ReqRes = ReqBody & { alreadyVoted: boolean };
const logger = createLogChild('handler', 'vote');

/*-------------------------request-------------------------*/

export async function votePostHandle(
  req: Request<{}, ReqRes, ReqBody, ReqQuery>,
  res: Response<ReqRes>
) {
  if (!isValidObjectId(req.query.eventId)) {
    res.status(400);
    throw new Error('Invalid event id');
  }
  const body = req.body;
  const user = getDbUserId(res);
  const event = await isEventExist(req.query.eventId);

  if (!event) {
    res.status(404);
    throw new Error('Cannot find event with this id');
  } else if (!body.dates) {
    res.status(400);
    throw new Error('Required field is missing');
  } else if (!user) {
    res.status(417);
    throw new Error('Cannot get sender user id');
  }
  
  const voteId = await isVoteExist(user, event);
  let alreadyVoted: boolean;
  
  if (voteId) {
    const vDates = await getVoteById(voteId).select<{ dates: any[] }>('dates');
    alreadyVoted = !!vDates?.dates.length;
  } else {
    alreadyVoted = false;
  }

  const vote = await (!voteId
    ? createVote({ user, event, ...body })
    : updateVote(voteId, body));

  if (!vote) {
    res.status(500);
    throw new Error('Vote cannot be created');
  }

  console.log(`vote ${!voteId ? 'created' : 'updated'}`, vote);
  logger.info(`vote ${!voteId ? 'created' : 'updated'}`, vote);
  // convert dates to response
  const dFormat = 'yyyy-MM-dd';
  const tFormat = "yyyy-MM-dd'T'HH:mm:ss";
  const dates = vote.dates.map((d) => ({
    date: format(d.date, dFormat),
    voteType: d.voteType,
    start: d.start ? format(d.start, tFormat) : undefined,
    end: d.end ? format(d.end, tFormat) : undefined,
  }));

  res.status(200).json({ dates, alreadyVoted });
}