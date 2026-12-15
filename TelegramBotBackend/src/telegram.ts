import TelegramBot from 'node-telegram-bot-api';
import { getTgLocalize } from './utils/localize';
import { createLogChild } from './logs';
import { upsertUser } from './database';
import { env } from './env';
import {
  createdCommandHandle,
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
