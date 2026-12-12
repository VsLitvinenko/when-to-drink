import { getEventById, IEventDb, IUserDb, isEventDateVoted, setEventResultDate } from '../../database';
import { notifyEventMembersAboutResultDate } from '../../telegram';
import { getDbUserId } from '../../middlewares';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';
import { format, isValid } from 'date-fns';


/*-------------------------types-------------------------*/

type ReqPar = {
  id: string;
};

type ReqBody = {
  date?: string | null;
};

type ReqRes = {
  id: string;
  resultDate: string | null;
  notified: number;
};

const logger = createLogChild('handler', 'result');

/*-------------------------request-------------------------*/

export async function resultSelectDateHandle(
  req: Request<ReqPar, ReqRes, ReqBody>,
  res: Response<ReqRes>
) {
  const creator = getDbUserId(res);
  const dateValue = req.body?.date;

  if (dateValue !== null && typeof dateValue !== 'string') {
    res.status(400);
    throw new Error('Field date must be a string or null');
  }

  const date = dateValue === null ? null : new Date(dateValue);

  if (date !== null && !isValid(date)) {
    res.status(400);
    throw new Error('Invalid date format');
  }

  const event = await getEventById(req.params.id)
    .select<EMembers>(['_id', 'creator', 'name', 'members'])
    .populate<{ members: VUserInfo[] }>('members', ['_id', 'tgId', 'tgLanguageCode']);

  if (!event) {
    res.status(404);
    throw new Error('Cannot find event to select result date');
  } else if (String(event.creator) !== String(creator)) {
    res.status(403);
    throw new Error('You have no rights to select result date for this event');
  }

  if (date && !(await isEventDateVoted(event._id, date))) {
    res.status(422);
    throw new Error('Selected date has no votes in this event');
  }

  await setEventResultDate(event._id, date);
  let notified = 0;

  if (date) {
    // notify all event participants except creator about the selected date
    const users = (event.members ?? [])
      .filter((member) => !!member)
      .filter((member) => String(member._id) !== String(event.creator))
      .map((member) => ({ tgId: member.tgId, tgLanguageCode: member.tgLanguageCode }));

    notified = await notifyEventMembersAboutResultDate(event as any, users, date);
  }

  const requestRes = {
    id: String(event._id),
    resultDate: date ? format(date, 'yyyy-MM-dd') : null,
    notified,
  };

  console.log('event result date selected', requestRes);
  logger.info('event result date selected', requestRes);
  res.status(200).json(requestRes);
}

/*-------------------------helpers-------------------------*/

type EMembers = Pick<IEventDb, '_id' | 'creator' | 'name' | 'members'>;
type VUserInfo = Pick<IUserDb, '_id' | 'tgId' | 'tgLanguageCode'>;
