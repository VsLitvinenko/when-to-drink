import { getAvatarUrl, getEventById, IEvent, upsertEventAvatar } from '../../database';
import { randomUUID } from 'node:crypto';
import { getDbUserId } from './../../middlewares';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';
import { isValidObjectId } from 'mongoose';


/*-------------------------types-------------------------*/

type ReqPar = {
  id: string;
};

type ReqRes = {
  id: string;
  avatarUrl: string;
};
const logger = createLogChild('handler', 'avatar');

/*-------------------------request-------------------------*/

export async function eventAvatarPostHandle(
  req: Request<ReqPar, ReqRes>,
  res: Response<ReqRes>
) {
  if (!isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid event id');
  }
  const file = req.file;
  const creator = getDbUserId(res);

  if (!file) {
    res.status(400);
    throw new Error('Avatar file is missing');
  } else if (!creator) {
    res.status(502);
    throw new Error('Cannot get request creator');
  }

  const event = await getEventById(req.params.id).select<ECreator>('creator');

  if (!event) {
    res.status(404);
    throw new Error('Cannot find event');
  } else if (String(event.creator) !== String(creator)) {
    res.status(403);
    throw new Error('You have no rights to modify avatar of this event');
  }

  // publicId is regenerated on every upload, so cached avatar URLs stay immutable
  const avatar = await upsertEventAvatar(event._id, {
    publicId: randomUUID(),
    data: file.buffer,
    contentType: file.mimetype,
    size: file.size,
  });
  
  if (!avatar) {
    res.status(500);
    throw new Error('Failed to save event avatar');
  }

  console.log('event avatar saved', { eventId: String(event._id) });
  logger.info('event avatar saved', { eventId: String(event._id) });

  res.status(200).json({
    id: String(event._id),
    avatarUrl: getAvatarUrl(avatar),
  });
}

/*-------------------------helpers-------------------------*/

type ECreator = Pick<IEvent, 'creator'>;
