import { getEventAvatarByPublicId } from '../../database';
import { Request, Response } from 'express';
import { createLogChild } from '../../logs';


/*-------------------------types-------------------------*/

type ReqPar = {
  publicId: string;
};
const logger = createLogChild('handler', 'avatar');

/*-------------------------request-------------------------*/

export async function eventAvatarGetHandle(
  req: Request<ReqPar>,
  res: Response
) {
  const avatar = await getEventAvatarByPublicId(req.params.publicId);
  if (!avatar) {
    res.status(404);
    throw new Error('Cannot find event avatar');
  }

  // publicId is unique per upload, so the content behind the URL never changes
  res.set('Content-Type', avatar.contentType);
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.set('ETag', `"${avatar.publicId}"`);
  res.set('X-Content-Type-Options', 'nosniff');
  res.status(200).send(avatar.data);
}
