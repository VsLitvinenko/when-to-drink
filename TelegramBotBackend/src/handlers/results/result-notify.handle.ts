import { getEventById, IEventDb, IUserDb, setEventNotificationCooldown } from '../../database';
import { notifyEventMembersAboutResultDate } from '../../notifications';
import { DateOnly, Instant, toDateOnly } from '../../utils/date';
import { getDbUserId } from '../../middlewares';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';
import { isValidObjectId } from 'mongoose';


/*-------------------------types-------------------------*/

type ReqPar = {
  id: string;
};

type ReqRes = {
  id: string;
  resultDate: DateOnly;
  notified: number;
  notificationCooldown: Instant | null;
};

const logger = createLogChild('handler', 'result');

/*-------------------------request-------------------------*/

export async function resultNotifyHandle(
  req: Request<ReqPar, ReqRes>,
  res: Response<ReqRes>
) {
  if (!isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid event id');
  }
  const creator = getDbUserId(res);
  const event = await getEventById(req.params.id)
    .select<EMembers>(['_id', 'creator', 'name', 'members', 'resultDate', 'notificationCooldown'])
    .populate<{ members: VUserInfo[] }>('members', ['_id', 'tgId', 'tgLanguageCode', 'allowsWriteToPm']);

  if (!event) {
    res.status(404);
    throw new Error('Cannot find event to notify');
  } else if (String(event.creator) !== String(creator)) {
    res.status(403);
    throw new Error('You have no rights to notify this event members');
  } else if (!event.resultDate) {
    res.status(422);
    throw new Error('Result date is not selected for this event');
  }

  const notificationCooldown = event.notificationCooldown
    ? new Date(event.notificationCooldown).getTime()
    : null;

  if (notificationCooldown !== null && notificationCooldown > Date.now()) {
    res.status(429);
    throw new Error('Event members were notified less than an hour ago');
  }

  // notify all event participants except creator about the selected date
  const users = (event.members ?? [])
    .filter((member) => !!member)
    .filter((member) => String(member._id) !== String(event.creator))
    .filter((member) => member.allowsWriteToPm !== false)
    .map((member) => ({ tgId: member.tgId, tgLanguageCode: member.tgLanguageCode }));

  const resultDateDb = event.resultDate!;
  const notified = await notifyEventMembersAboutResultDate(event as any, users, resultDateDb);

  let nextNotificationAt: Date | null = null;
  if (notified > 0) {
    // update only if somebody was successfully notified
    nextNotificationAt = await setEventNotificationCooldown(event._id);
  }

  const requestRes = {
    id: String(event._id),
    notified,
    resultDate: toDateOnly(resultDateDb),
    notificationCooldown: nextNotificationAt
      ? nextNotificationAt.toISOString()
      : null,
  };

  console.log('event members notified about result date', requestRes);
  logger.info('event members notified about result date', requestRes);
  res.status(200).json(requestRes);
}

/*-------------------------helpers-------------------------*/

type EMembers = Pick<IEventDb, '_id' | 'creator' | 'name' | 'members' | 'resultDate' | 'notificationCooldown'>;
type VUserInfo = Pick<IUserDb, '_id' | 'tgId' | 'tgLanguageCode' | 'allowsWriteToPm'>;
