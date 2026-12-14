import { RequestHandler, Response } from 'express';
import { getAuthData } from './auth.middleware';
import { createUser, isTgUserExist, IUser, updateUser } from '../database';
import { createLogChild } from '../logs';

const userIdKey = 'dbUserId';
const handleMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const logger = createLogChild('middleware', 'dbUser');

export const dbUserMiddleware: RequestHandler = async (req, res, next) => {
  if (!handleMethods.has(req.method)) {
    return next();
  }
  try {
    const authData = getAuthData(res);
    if (!authData || !authData.user) {
      throw new Error('dbUserMiddleware: no tg auth data');
    }

    const dbId = await isTgUserExist(authData.user.id);
    const allowsWriteToPm = authData.user.allows_write_to_pm;

    const iUser: IUser = {
      tgId: authData.user.id,
      username: authData.user.username,
      firstName: authData.user.first_name,
      lastName: authData.user.last_name,
      photoUrl: authData.user.photo_url,
      tgLanguageCode: authData.user.language_code,
      // initData is a snapshot taken when the mini app was opened,
      // so it can only confirm that write access exists.
      // Never downgrade the flag here:
      // the user might have granted access later in the same session.
      ...(allowsWriteToPm === true ? { allowsWriteToPm: true } : {}),
    };
    const user = await (!dbId ? createUser(iUser) : updateUser(dbId, iUser));
    if (!user) {
      throw new Error('dbUserMiddleware: cannot create/find user');
    }

    console.log(`database user ${!dbId ? 'created' : 'updated'}`, user);
    logger.info(`database user ${!dbId ? 'created' : 'updated'}`, user);
    res.locals[userIdKey] = user._id;
    return next();
  } catch (e) {
    console.log('Create user error', e);
    logger.error('Create user error', e);
    res.status(400);
    return next(e);
  }
};

export const getDbUserId = (res: Response): any => {
  return res.locals[userIdKey];
};