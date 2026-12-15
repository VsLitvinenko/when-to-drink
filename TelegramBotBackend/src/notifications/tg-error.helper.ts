import { createLogChild } from '../logs';
import { setUserWriteAccess } from '../database';

const logger = createLogChild('telegram', 'notifyError');

// Telegram answers 403 when the user blocked the bot or never started a chat with it.
// node-telegram-bot-api wraps the response body into `error.response.body`.
export const isUnreachableTgError = (e: unknown): boolean => {
  const body = (e as any)?.response?.body;
  if (!body) {
    return false;
  } else if (body.error_code === 403) {
    return true;
  }
  return /chat not found|bot was blocked by the user|user is deactivated/i.test(body.description ?? '');
};

// Marks the user as unreachable so following notifications skip them.
// Never throws: a failed bookkeeping update must not break notification sending.
export const markUserUnreachable = async (tgId: number): Promise<void> => {
  try {
    await setUserWriteAccess(tgId, false);
  } catch (e) {
    logger.warn('cannot mark user as unreachable', { tgId }, e);
  }
};
