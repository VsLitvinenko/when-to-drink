import TelegramBot from 'node-telegram-bot-api';
import { createLogChild } from './logs';
import { upsertUser } from './database';
import { env } from './env';
import {
  createdCommandHandle,
  getTgLocalize,
  joinedCommandHandle,
  reportBugCommandHandle,
  startCommandHandle,
  TelegramLocalize,
  updateReportCommandHandle,
} from './handlers/telegram';



/*-------------------------init bot-------------------------*/

const logger = createLogChild('telegram', 'bot');
export const bot = new TelegramBot(env.tgToken(), { polling: false });

export const initTgBot = async () => {
  bot.on('message', async (msg) => {
    if (!msg.from) {
      return;
    }
    
    try {
      const chatId = msg.chat.id;
      const text = msg.text;
      switch (text) {
        case '/start':
          await saveBotStart(msg.from);
          await startCommandHandle(bot, chatId, msg.from);
          break;
        case '/created':
          await createdCommandHandle(bot, chatId, msg.from);
          break;
        case '/joined':
          await joinedCommandHandle(bot, chatId, msg.from);
          break;
        case '/reportbug':
          await reportBugCommandHandle(bot, chatId, msg.from);
          break;
        case '/updatereport':
          await updateReportCommandHandle(bot, chatId, msg.from);
          break;
      }
    } catch (e) {
      await handleBotError(msg, e);
    }
  });

  await bot.startPolling();
  logger.info('Telegram bot polling started');
};

export const stopTgBot = async () => {
  await bot.stopPolling();
};

/*-------------------------helpers-------------------------*/

// /start always means the user has a private chat with the bot,
// so the bot is allowed to send messages.
const saveBotStart = async (user: TelegramBot.User) => {
  try {
    await upsertUser(
      {
        tgId: user.id,
        username: user.username,
        firstName: user.first_name,
        lastName: user.last_name,
        tgLanguageCode: user.language_code,
      },
      { allowsWriteToPm: true, botStartedAt: new Date() }
    );
  } catch (e) {
    // DB problems must not break the command itself
    console.error('cannot save bot start', user, e);
    logger.error('cannot save bot start', user, e);
  }
};

export const handleBotError = async (msg: TelegramBot.Message, e: any) => {
  const loc = getTgLocalize(msg.from);
  console.log('tg bot command error', msg, e);
  logger.error('tg bot command error', msg, e);
  await bot.sendMessage(msg.chat.id, TelegramLocalize.Error[loc]);
};

export const getBotUrl = async () => {
  const botInfo = await bot.getMe();
  return `https://t.me/${botInfo.username}`;
};

/*-------------------------avatars-------------------------*/

const avatarLogger = createLogChild('telegram', 'avatar');

// Max width of the profile photo we serve. Telegram gives us a set of sizes,
// picking the largest one not wider than this keeps payloads small.
const AVATAR_MAX_WIDTH = 320;

export type TUserAvatarRef = {
  fileId: string;
  // file_unique_id changes whenever the user changes their profile photo,
  // so it is a stable version marker for cache invalidation.
  version: string;
};

export const getUserAvatarRef = async (tgId: number): Promise<TUserAvatarRef | null> => {
  const photos = await bot.getUserProfilePhotos(tgId, { limit: 1 });
  const sizes = photos?.photos?.[0];
  if (!sizes || sizes.length === 0) {
    return null;
  }
  const best = sizes
    .filter((size) => size.width <= AVATAR_MAX_WIDTH)
    .sort((a, b) => b.width - a.width)[0] ?? sizes[0];
  return { fileId: best.file_id, version: best.file_unique_id };
};

export type TUserAvatarBytes = {
  data: Buffer;
  contentType: string;
};

export const downloadTgFile = async (fileId: string): Promise<TUserAvatarBytes | null> => {
  // getFileLink returns a URL containing the bot token; it never leaves the server,
  // only the downloaded bytes are handed to clients.
  const link = await bot.getFileLink(fileId);
  const response = await fetch(link);
  if (!response.ok) {
    avatarLogger.warn('cannot download telegram file', { fileId, status: response.status });
    return null;
  }
  return {
    data: Buffer.from(await response.arrayBuffer()),
    contentType: response.headers.get('content-type') ?? 'image/jpeg',
  };
};
