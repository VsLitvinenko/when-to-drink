import { getEventById, getVotesByEvent, getUserAvatarUrl, isEventExist, IEventDb, IUserDb, IVoteDb } from '../../database';
import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';


/*-------------------------types-------------------------*/

type ReqPar = {
  id: string;
};

type ReqRes = Array<{
	id: string;
  fullName: string;
  photoUrl?: string;
  username?: string;
  alreadyVoted: boolean;
}>

/*-------------------------request-------------------------*/

export async function eventGetUsersHandle(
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
    .select<EMembers>('members')
    .populate<{ members: VUserInfo[] }>('members', [
			'_id',
      'username',
      'firstName',
      'lastName',
      'photoUrl',
    ]);

  if (!event || !event.members || event.members.length === 0) {
    res.status(200).json([]);
    return
  }
  const votes = await getVotesByEvent(eventId).select<VUser>(['user', 'dates']);

  const votedIds = new Set(votes
    .filter((vote) => vote.dates.length > 0)
    .map((vote) => String(vote.user))
  );

  const mappedUsers = event.members
    .filter((member) => !!member)
    .map((member) => ({
			id: String(member._id),
      fullName: `${member.firstName} ${member.lastName}`,
      photoUrl: getUserAvatarUrl(member),
      username: member.username,
      alreadyVoted: votedIds.has(String(member._id)),
    }));

  res.status(200).json(mappedUsers);
}

/*-------------------------helpers-------------------------*/

type EMembers = Pick<IEventDb, 'members'>;
type VUser = Pick<IVoteDb, 'user' | 'dates'>;
type VUserInfo = Pick<IUserDb, '_id' | 'username' | 'firstName' | 'lastName' | 'photoUrl'>;