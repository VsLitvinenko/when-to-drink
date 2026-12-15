import { getEventById, getUserAvatarUrl, getUserByTgId, IEventDb, isEventDateVoted, isEventExist, IUserDb } from '../../database';
import { toDateOnly, DateOnly, Instant } from '../../utils/date';
import { getAuthData } from '../../middlewares';
import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';

/*-------------------------types-------------------------*/

type ReqPar = {
  id: string;
};

type ReqRes = {
  id: string;
  canEdit: boolean;
  isUserMember: boolean;
  name: string;
  starts: DateOnly;
  ends: DateOnly;
  avatarUrl: string | null;
  resultDate: DateOnly | null;
  description?: string;
  specifyDaysOfWeek: boolean;
  isoDaysOfWeek?: number[];
  notificationCooldown?: Instant;
  creator: {
    fullName: string;
    photoUrl?: string;
  };
};

/*-------------------------request-------------------------*/

export async function eventGetInfoHandle(
  req: Request<ReqPar, ReqRes>,
  res: Response<ReqRes>
) {
  if (!isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid event id');
  }
  const eventId = await isEventExist(req.params.id);
  if (!eventId) {
    res.status(404);
    throw new Error('Cannot find event');
  }
  const event = await getEventById(eventId)
    .select<EInfo>(['-votes', '-createdAt', '-updatedAt'])
    .populate<{ creator: ECreatorInfo }>('creator', [
      '_id',
      'tgId',
      'firstName',
      'lastName',
      'photoUrl',
    ]);

  if (!event || !event.id) {
    res.status(404);
    throw new Error('Cannot find event');
  }

  const requestUserTgId = getAuthData(res).user.id;
  const dbUser = await getUserByTgId(requestUserTgId);
  const creator = event.creator;

  let resultDate: DateOnly | null = null;
  const dbResultDate = event.resultDate;
  if (dbResultDate) {
    // if result date became empty (no votes on that date anymore)
    resultDate = (await isEventDateVoted(eventId, dbResultDate))
      ? toDateOnly(dbResultDate)
      : null;
  }

  res.status(200).json({
    id: String(event.id),
    canEdit: requestUserTgId === creator.tgId,
    isUserMember: !!dbUser && event.members.includes(dbUser.id),
    name: event.name,
    resultDate: resultDate ?? null,
    starts: toDateOnly(event.starts),
    ends: toDateOnly(event.ends),
    avatarUrl: event.avatarUrl ?? null,
    description: event.description,
    specifyDaysOfWeek: event.specifyDaysOfWeek,
    isoDaysOfWeek: event.isoDaysOfWeek ?? undefined,
    notificationCooldown: event.notificationCooldown
      ? event.notificationCooldown.toISOString()
      : undefined,
    creator: {
      fullName: `${creator.firstName} ${creator.lastName}`,
      photoUrl: getUserAvatarUrl(creator),
    },
  });
}

/*-------------------------helpers-------------------------*/

type EInfo = Omit<IEventDb, 'votes' | 'createdAt' | 'updatedAt'>;
type ECreatorInfo = Pick<IUserDb, '_id' | 'tgId' | 'firstName' | 'lastName' | 'photoUrl'>;