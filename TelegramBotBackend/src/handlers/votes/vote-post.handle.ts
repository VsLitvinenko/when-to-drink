import { DateOnly, isDateOnly, isWallTime, parseDateOnly, parseWallTime, toDateOnly, toWallTime, WallTime } from '../../utils/date';
import { createVote, getVoteById, isEventExist, isVoteExist, updateVote } from '../../database';
import { getDbUserId } from '../../middlewares';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';
import { isValidObjectId } from 'mongoose';


/*-------------------------types-------------------------*/

type ReqQuery = {
  eventId: string;
}

type ReqBody = {
  dates: Array<{
    date: DateOnly;
    voteType: string;
    start?: WallTime;
    end?: WallTime;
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

  // strict input validation: date-only (YYYY-MM-DD) and wall-time (HH:mm)
  for (const item of body.dates) {
    if (!isDateOnly(item.date)) {
      res.status(400);
      throw new Error('Invalid date format, expected YYYY-MM-DD');
    }
    if (item.start !== undefined && !isWallTime(item.start)) {
      res.status(400);
      throw new Error('Invalid start time format, expected HH:mm');
    }
    if (item.end !== undefined && !isWallTime(item.end)) {
      res.status(400);
      throw new Error('Invalid end time format, expected HH:mm');
    }
    if (item.start !== undefined && item.end !== undefined && item.start >= item.end) {
      res.status(400);
      throw new Error('Start time must be before end time');
    }
  }

  const voteId = await isVoteExist(user, event);
  let alreadyVoted: boolean;

  if (voteId) {
    const vDates = await getVoteById(voteId).select<{ dates: any[] }>('dates');
    alreadyVoted = !!vDates?.dates.length;
  } else {
    alreadyVoted = false;
  }

  const dbDates = body.dates.map((d) => ({
    voteType: d.voteType,
    date: parseDateOnly(d.date),
    start: d.start !== undefined ? parseWallTime(d.date, d.start) : undefined,
    end: d.end !== undefined ? parseWallTime(d.date, d.end) : undefined,
  }));

  const vote = await (!voteId
    ? createVote({ user, event, dates: dbDates })
    : updateVote(voteId, { dates: dbDates }));

  if (!vote) {
    res.status(500);
    throw new Error('Vote cannot be created');
  }

  console.log(`vote ${!voteId ? 'created' : 'updated'}`, vote);
  logger.info(`vote ${!voteId ? 'created' : 'updated'}`, vote);
  // convert dates to response
  const dates = vote.dates.map((d) => ({
    date: toDateOnly(d.date),
    voteType: d.voteType,
    start: d.start ? toWallTime(d.start) : undefined,
    end: d.end ? toWallTime(d.end) : undefined,
  }));

  res.status(200).json({ dates, alreadyVoted });
}
