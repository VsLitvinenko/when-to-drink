import { getDbUserId } from './../../middlewares';
import { getEventById, IEventDb, PEvent, updateEvent } from '../../database';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';
import { format } from 'date-fns';
import { isValidObjectId } from 'mongoose';


/*-------------------------types-------------------------*/

type ReqPar = {
  id: string;
};

type ReqBody = {
  name?: string;
  starts?: string;
  ends?: string;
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
  const event = await getEventById(req.params.id).select<ECreator>('creator');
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
    starts: format(newEvent.starts, 'yyyy-MM-dd'),
    ends: format(newEvent.ends, 'yyyy-MM-dd'),
    description: newEvent.description ?? undefined,
    specifyDaysOfWeek: newEvent.specifyDaysOfWeek,
    isoDaysOfWeek: newEvent.isoDaysOfWeek,
  }); 
}

/*-------------------------helpers-------------------------*/

type ECreator = Pick<IEventDb, 'creator'>;
