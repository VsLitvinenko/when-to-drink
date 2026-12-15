import { DateOnly, isDateOnly, toDateOnly } from '../../utils/date';
import { sendMessageOnCreateEvent } from '../../notifications';
import { getAuthData, getDbUserId } from '../../middlewares';
import { createEvent } from '../../database';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';


/*-------------------------types-------------------------*/

type ReqBody = {
  name: string;
  starts: DateOnly;
  ends: DateOnly;
  description?: string;
  specifyDaysOfWeek: boolean;
  isoDaysOfWeek?: number[];
};

type ReqRes = ReqBody & { id: string; };
const logger = createLogChild('handler', 'event');

/*-------------------------request-------------------------*/

export async function eventPostHandle(
  req: Request<{}, ReqRes, ReqBody>,
  res: Response<ReqRes>
) {
  const body = req.body;
  const creator = getDbUserId(res);
  if (!body.name || !body.starts || !body.ends) {
    res.status(400);
    throw new Error('Required field is missing');
  } else if (!isDateOnly(body.starts) || !isDateOnly(body.ends)) {
    res.status(400);
    throw new Error('Invalid date format, expected YYYY-MM-DD');
  } else if (body.starts >= body.ends) {
    res.status(400);
    throw new Error('Start date must be before end date');
  } else if (!creator) {
    res.status(502);
    throw new Error('Cannot get request creator');
  }

  const event = await createEvent({ ...body, creator});
  if (!event) {
    res.status(500);
    throw new Error('Failed to create event');
  }

  console.log('event created', event);
  logger.info('event created', event);
  const userData = getAuthData(res);
  if (userData) {
    await sendMessageOnCreateEvent(userData, event as any);
  }
  res.status(200).json({
    id: String(event._id),
    name: event.name,
    starts: toDateOnly(event.starts),
    ends: toDateOnly(event.ends),
    description: event.description ?? undefined,
    specifyDaysOfWeek: event.specifyDaysOfWeek,
    isoDaysOfWeek: event.isoDaysOfWeek,
  });
}