import { getDbUserId } from './../../middlewares';
import { deleteEventAvatarByEvent, getEventById, IEvent } from '../../database';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';
import { isValidObjectId } from 'mongoose';


/*-------------------------types-------------------------*/

type ReqPar = {
  id: string;
};

type ReqRes = { id: string };
const logger = createLogChild('handler', 'avatar');

/*-------------------------request-------------------------*/

export async function eventAvatarDeleteHandle(
  req: Request<ReqPar, ReqRes>,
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
    throw new Error('Cannot find event');
  } else if (String(event.creator) !== String(creator)) {
    res.status(403);
    throw new Error('You have no rights to delete avatar of this event');
  }

  const avatar = await deleteEventAvatarByEvent(event._id);
  if (!avatar) {
    res.status(404);
    throw new Error('Cannot find event avatar to delete');
  }

  console.log('event avatar deleted', { eventId: String(event._id), publicId: avatar.publicId });
  logger.info('event avatar deleted', { eventId: String(event._id), publicId: avatar.publicId });
  res.status(200).json({ id: String(event._id) });
}

/*-------------------------helpers-------------------------*/

type ECreator = Pick<IEvent, 'creator'>;
