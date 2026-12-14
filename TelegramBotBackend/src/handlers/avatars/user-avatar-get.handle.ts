import { buildUserAvatarPlaceholder, getUserAvatar } from '../../utils/user-avatar';
import { getUserById, IUserDb } from '../../database';
import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';

/*-------------------------types-------------------------*/

type ReqPar = {
  userId: string;
};

type TAvatarUser = Pick<IUserDb, 'tgId' | 'firstName' | 'lastName' | 'username'>;

// Content is resolved by version, so a short max-age + ETag is enough:
// a changed avatar shows up within an hour, revalidation is free (304).
const CACHE_CONTROL = 'public, max-age=3600';
const USER_FIELDS = ['tgId', 'firstName', 'lastName', 'username'];

/*-------------------------request-------------------------*/

export async function userAvatarGetHandle(
  req: Request<ReqPar>,
  res: Response
) {
  if (!isValidObjectId(req.params.userId)) {
    res.status(400);
    throw new Error('Invalid user id');
  }

  const user = await getUserById(req.params.userId).select<TAvatarUser>(USER_FIELDS);
  if (!user) {
    res.status(404);
    throw new Error('Cannot find user');
  }

  const avatar = await getUserAvatar(user.tgId);
  const image = avatar ?? buildUserAvatarPlaceholder(user);

  res.set('ETag', image.etag);
  res.set('Cache-Control', CACHE_CONTROL);
  res.set('X-Avatar-Placeholder', avatar ? '0' : '1');

  if (req.headers['if-none-match'] === image.etag) {
    res.status(304).end();
    return;
  }

  res.set('Content-Type', image.contentType);
  res.set('Content-Length', String(image.data.length));
  res.set('X-Content-Type-Options', 'nosniff');
  res.status(200).send(image.data);
}
