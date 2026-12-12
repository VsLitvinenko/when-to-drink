import { getDbUserId } from './../../middlewares';
import { deleteVoteByUser, getEventById, IEventDb, removeMemberFromEvent } from '../../database';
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
  voteDeleted: boolean;
};
const logger = createLogChild('handler', 'event');

/*-------------------------request-------------------------*/

export async function eventLeaveHandle(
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
    throw new Error('Cannot find event to leave');
  }

  const memberIds = (event.members ?? []).map((m) => String(m));
  if (String(event.creator) === String(userId)) {
    // creator cannot leave: do nothing
    res.status(200).json({
      id: String(event._id),
      members: memberIds,
      voteDeleted: false,
    });
    return;
  }

  await removeMemberFromEvent(event._id, userId);
  const vote = await deleteVoteByUser(event._id, userId);
  const members = memberIds.filter((m) => m !== String(userId));
  console.log('event left', event._id, userId);
  logger.info('event left', { eventId: event._id, userId, voteDeleted: !!vote });
  res.status(200).json({
    id: String(event._id),
    members,
    voteDeleted: !!vote,
  });
}

/*-------------------------helpers-------------------------*/

type EMembers = Pick<IEventDb, 'creator' | 'members'>;
