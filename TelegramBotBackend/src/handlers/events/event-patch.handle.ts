import { getEventById, IEventDb, PEvent, updateEvent } from '../../database';
import { DateOnly, isDateOnly, toDateOnly } from '../../utils/date';
import { getDbUserId } from './../../middlewares';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';
import { isValidObjectId } from 'mongoose';


/*-------------------------types-------------------------*/

type ReqPar = {
  id: string;
};

type ReqBody = {
  name?: string;
  starts?: DateOnly;
  ends?: DateOnly;
  description?: string;
  specifyDaysOfWeek?: boolean;
  isoDaysOfWeek?: number[];
};

type ReqRes = ReqBody & { id: string };
const logger = createLogChild('handler', 'event');
const editableFields: ReadonlyArray<keyof ReqBody> = [
  'name',
  'starts',
  'ends',
  'description',
  'specifyDaysOfWeek',
  'isoDaysOfWeek',
];

/*-------------------------request-------------------------*/

export async function eventPatchHandle(
  req: Request<ReqPar, ReqRes, ReqBody>,
  res: Response<ReqRes>
) {
  if (!isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid event id');
  }
  const creator = getDbUserId(res);
  const event = await getEventById(req.params.id).select<ECreator>(['_id', 'creator']);

  if (!event) {
    res.status(404);
    throw new Error('Cannot find event to modify');
  } else if (String(event.creator) !== String(creator)) {
    res.status(403);
    throw new Error('You have no rights to modify this event');
  }

  const body = req.body ?? {};
  const updates: PEvent = Object.fromEntries(
    editableFields
      .filter((field) => Object.prototype.hasOwnProperty.call(body, field))
      .map((field) => [field, body[field]])
  );

  // strict validation for provided dates only
  if (updates.starts !== undefined && !isDateOnly(updates.starts)) {
    res.status(400);
    throw new Error('Invalid start date format, expected YYYY-MM-DD');
  }
  if (updates.ends !== undefined && !isDateOnly(updates.ends)) {
    res.status(400);
    throw new Error('Invalid end date format, expected YYYY-MM-DD');
  }
  if (updates.starts !== undefined && updates.ends !== undefined && updates.starts >= updates.ends) {
    res.status(400);
    throw new Error('Start date must be before end date');
  }

  const newEvent = await updateEvent(event._id, updates);
  if (!newEvent) {
    res.status(500);
    throw new Error('Failed to update event');
  }

  console.log('event updated', newEvent);
  logger.info('event updated', newEvent);
  res.status(200).json({
    id: String(newEvent._id),
    name: newEvent.name,
    starts: toDateOnly(newEvent.starts),
    ends: toDateOnly(newEvent.ends),
    description: newEvent.description ?? undefined,
    specifyDaysOfWeek: newEvent.specifyDaysOfWeek,
    isoDaysOfWeek: newEvent.isoDaysOfWeek,
  }); 
}

/*-------------------------helpers-------------------------*/

type ECreator = Pick<IEventDb, '_id' | 'creator'>;
