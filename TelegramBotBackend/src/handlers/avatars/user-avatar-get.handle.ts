import { getUserById } from '../../database';
import { getUserAvatar } from '../../user-avatar-cache';
import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';

/*-------------------------types-------------------------*/

type ReqPar = {
  userId: string;
};

// Content is resolved by version, so a short max-age + ETag is enough:
// a changed avatar shows up within an hour, revalidation is free (304).
const CACHE_CONTROL = 'public, max-age=3600';

/*-------------------------request-------------------------*/

export async function userAvatarGetHandle(
  req: Request<ReqPar>,
  res: Response
) {
  if (!isValidObjectId(req.params.userId)) {
    res.status(400);
    throw new Error('Invalid user id');
  }

  const user = await getUserById(req.params.userId).select<{ tgId: number }>('tgId');
  if (!user) {
    res.status(404);
    throw new Error('Cannot find user');
  }

  const avatar = await getUserAvatar(user.tgId);
  if (!avatar) {
    res.status(404);
    throw new Error('Cannot get user avatar');
  }

  res.set('ETag', avatar.etag);
  res.set('Cache-Control', CACHE_CONTROL);

  if (req.headers['if-none-match'] === avatar.etag) {
    res.status(304).end();
    return;
  }

  res.set('Content-Type', avatar.contentType);
  res.set('Content-Length', String(avatar.data.length));
  res.set('X-Content-Type-Options', 'nosniff');
  res.status(200).send(avatar.data);
}
