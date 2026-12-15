import { getDbUserId } from './../../middlewares';
import { addMemberToEvent, getEventById, IEventDb } from '../../database';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';
import { isValidObjectId } from 'mongoose';


/*-------------------------types-------------------------*/

type ReqPar = {
  id: string;
};

type ReqRes = {
  id: string;
  members: string[];
};

const logger = createLogChild('handler', 'event');

/*-------------------------request-------------------------*/

export async function eventJoinHandle(
  req: Request<ReqPar, ReqRes>,
  res: Response<ReqRes>
) {
  if (!isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid event id');
  }
  const userId = getDbUserId(res);
  const event = await getEventById(req.params.id).select<EMembers>('creator members');
  if (!event) {
    res.status(404);
    throw new Error('Cannot find event to join');
  }

  const memberIds = (event.members ?? []).map((m) => String(m));
  if (String(event.creator) === String(userId)) {
    // creator is always considered a member: do nothing
    res.status(200).json({
      id: String(event._id),
      members: memberIds,
    });
    return;
  }

  await addMemberToEvent(event._id, userId);
  const members = Array.from(new Set([...memberIds, String(userId)]));
  console.log('event joined', event._id, userId);
  logger.info('event joined', { eventId: event._id, userId });
  res.status(200).json({
    id: String(event._id),
    members,
  });
}

/*-------------------------helpers-------------------------*/

type EMembers = Pick<IEventDb, 'creator' | 'members'>;
