import { getEventById, getVotesByEvent, IEventDb, IVoteDb, IUserDb, setEventNotificationCooldown } from '../../database';
import { notifyEventMembersToVote } from '../../notifications';
import { getDbUserId } from './../../middlewares';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';
import { format } from 'date-fns';
import { isValidObjectId } from 'mongoose';


/*-------------------------types-------------------------*/

type ReqPar = {
  id: string;
};

type ReqRes = {
  id: string;
  notified: number;
  notificationCooldown: string | null;
};

const logger = createLogChild('handler', 'event');

/*-------------------------request-------------------------*/

export async function eventNotifyHandle(
  req: Request<ReqPar, ReqRes>,
  res: Response<ReqRes>
) {
  if (!isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid event id');
  }
  const creator = getDbUserId(res);
  const event = await getEventById(req.params.id)
    .select<EMembers>(['_id', 'creator', 'name', 'members', 'notificationCooldown'])
    .populate<{ members: VUserInfo[] }>('members', ['tgId', 'tgLanguageCode', 'allowsWriteToPm']);

  if (!event) {
    res.status(404);
    throw new Error('Cannot find event to notify');
  } else if (String(event.creator) !== String(creator)) {
    res.status(403);
    throw new Error('You have no rights to notify this event members');
  }

  const notificationCooldown = event.notificationCooldown
    ? new Date(event.notificationCooldown).getTime()
    : null;

  if (notificationCooldown !== null && notificationCooldown > Date.now()) {
    res.status(429);
    throw new Error('Event members were notified less than an hour ago');
  }

  const votes = await getVotesByEvent(event._id).select<VVote>(['user', 'dates']);
  const answeredUserIds = new Set(votes
    .filter((vote) => !!vote.dates?.length)
    .map((vote) => String(vote.user))
  );

  const usersToNotify = (event.members ?? [])
    .filter((m) => String(m._id) !== String(event.creator))
    .filter((m) => m.allowsWriteToPm !== false)
    .filter((m) => !answeredUserIds.has(String(m._id)))
    .map((m) => ({ tgId: m.tgId, tgLanguageCode: m.tgLanguageCode }));

  let notifiedDone = 0;
  let nextNotificationAt: Date | null = null;
  if (usersToNotify.length > 0) {
    notifiedDone = await notifyEventMembersToVote(event as any, usersToNotify);
    if (notifiedDone > 0) {
      // update only if somebody was successfully notified
      nextNotificationAt = await setEventNotificationCooldown(event._id);
    }
  }

  console.log('event members notified', event._id, usersToNotify.length);
  logger.info('event members notified', { eventId: event._id, notified: usersToNotify.length });

  res.status(200).json({
    id: String(event._id),
    notified: notifiedDone,
    notificationCooldown: nextNotificationAt
      ? format(nextNotificationAt, "yyyy-MM-dd'T'HH:mm:ss")
      : null,
  });
}

/*-------------------------helpers-------------------------*/

type EMembers = Pick<IEventDb, '_id' | 'creator' | 'name' | 'members' | 'notificationCooldown'>;
type VUserInfo = Pick<IUserDb, '_id' | 'tgId' | 'tgLanguageCode' | 'allowsWriteToPm'>;
type VVote = Pick<IVoteDb, 'user' | 'dates'>;