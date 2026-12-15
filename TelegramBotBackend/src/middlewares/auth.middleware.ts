import { InitData, parse, validate } from '@telegram-apps/init-data-node';
import { RequestHandler, Response } from 'express';
import { User } from 'node-telegram-bot-api';
import { createLogChild } from '../logs';
import { env } from '../env';

const authDataKey = 'initData';
const logger = createLogChild('middleware', 'auth');

export const authMiddleware: RequestHandler = (req, res, next) => {
  const headerName = 'Authorization';
  const authData = req.header(headerName);
  if (!authData) {
    res.status(401);
    console.warn('Not authorized user', req);
    logger.warn('Not authorized user', req);
    return next(new Error('You are not authorized'));
  }
  try {
    validate(authData, env.tgToken(), { expiresIn: env.tgTokenExpiresIn() });
    const parsedAuthData = parse(authData);

    if (!parsedAuthData.user) {
      throw new Error('authMiddleware: No user in tg data');
    }

    res.locals[authDataKey] = parsedAuthData;
    return next();
  } catch (e) {
    res.status(403);
    console.log('Forbidden user', req);
    logger.warn('Forbidden user', req);
    return next(new Error('Your auth data is invalid'));
  }
}

type InitDataWithUser = InitData & {
  user: User & {
    // present since Bot API 6.9;
    // tells whether the bot may message the user
    allows_write_to_pm?: boolean;
  };
}

export const getAuthData = (res: Response): InitDataWithUser => {
  return res.locals[authDataKey];
}