import { getEventById, IEventDb, isEventDateVoted, setEventResultDate } from '../../database';
import { DateOnly, isDateOnly, parseDateOnly, toDateOnly } from '../../utils/date';
import { getDbUserId } from '../../middlewares';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';
import { isValidObjectId } from 'mongoose';


/*-------------------------types-------------------------*/

type ReqPar = {
  id: string;
};

type ReqBody = {
  date?: DateOnly | null;
};

type ReqRes = {
  id: string;
  resultDate: DateOnly | null;
};

const logger = createLogChild('handler', 'result');

/*-------------------------request-------------------------*/

export async function resultSelectDateHandle(
  req: Request<ReqPar, ReqRes, ReqBody>,
  res: Response<ReqRes>
) {
  if (!isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid event id');
  }
  const creator = getDbUserId(res);
  const dateValue = req.body?.date;

  if (dateValue !== null && typeof dateValue !== 'string') {
    res.status(400);
    throw new Error('Field date must be a string or null');
  }

  if (dateValue !== null && !isDateOnly(dateValue)) {
    res.status(400);
    throw new Error('Invalid date format, expected YYYY-MM-DD');
  }

  const date = dateValue === null ? null : parseDateOnly(dateValue);
  const event = await getEventById(req.params.id).select<ECreator>(['_id', 'creator']);

  if (!event) {
    res.status(404);
    throw new Error('Cannot find event to select result date');
  } else if (String(event.creator) !== String(creator)) {
    res.status(403);
    throw new Error('You have no rights to select result date for this event');
  }

  if (date && !(await isEventDateVoted(event._id, date))) {
    res.status(422);
    throw new Error('Selected date has no votes in this event');
  }

  await setEventResultDate(event._id, date);

  const requestRes = {
    id: String(event._id),
    resultDate: date ? toDateOnly(date) : null,
  };

  console.log('event result date selected', requestRes);
  logger.info('event result date selected', requestRes);
  res.status(200).json(requestRes);
}

/*-------------------------helpers-------------------------*/

type ECreator = Pick<IEventDb, '_id' | 'creator'>;
