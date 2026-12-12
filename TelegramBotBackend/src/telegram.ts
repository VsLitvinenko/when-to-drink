import TelegramBot from 'node-telegram-bot-api';
import { createLogChild } from './logs';
import { InitData } from '@telegram-apps/init-data-node';
import { IEventDb, IReportDb, IUser } from './database';
import { format } from 'date-fns';
import { env } from './env';
import {
  createdCommandHandle,
  getTgLocalize,
  getTgLocalizeByCode,
  joinedCommandHandle,
  reportBugCommandHandle,
  startCommandHandle,
  TelegramLocalize,
  updateReportCommandHandle,
} from './handlers/telegram';



/*-------------------------init bot-------------------------*/

const logger = createLogChild('telegram', 'bot');
const bot = new TelegramBot(env.tgToken(), { polling: false });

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

export const sendMessageOnCreateEvent = async (data: InitData, event: IEventDb) => {
  if (!data.user) {
    return;
  }

  try {
    const botUrl = await getBotUrl();
    const loc = getTgLocalize(data.user as any);
    const options: TelegramBot.SendMessageOptions = { disable_web_page_preview: true };
    const eventLink = `${event.name} - ${botUrl}?startapp=event${event._id}`;
    const baseMessage = TelegramLocalize.EventCreated[loc];
    const shareMessage = TelegramLocalize.ShareWithFriends[loc];
    const message = `${baseMessage}:\n\n${eventLink}\n\n${shareMessage}`;
    await bot.sendMessage(data.user.id, message, options);
  } catch (e) {
    logger.warn(`Cannot send message to event ${event._id} creator`, data, event);
    console.log(`Cannot send message to event ${event._id} creator`);
    return;
  }
};

export const notifyEventMembersToVote = async (event: IEventDb, users: IUser[]): Promise<number> => {
  if (users.length === 0) {
    return 0;
  }

  const eventLink = await getBotUrl().then((url) => `${url}?startapp=event${event._id}`)
  const options: TelegramBot.SendMessageOptions = { disable_web_page_preview: true };
  const uniqueUsers = [...(new Map(users.map((u) => [u.tgId, u])).values())];

  const results = await Promise.allSettled(uniqueUsers.map((user) => {
    const loc = getTgLocalizeByCode(user.tgLanguageCode);
    const remindText = TelegramLocalize.RemindToVote[loc].replace('{eventName}', event.name);
    const message = `${remindText}\n${eventLink}`;
    return bot.sendMessage(user.tgId, message, options);
  }));

  results.forEach((result, i) => {
    if (result.status === 'rejected') {
      const warnStr =  `Cannot send reminder to user ${uniqueUsers[i].tgId} for event ${event._id}`;
      console.warn(warnStr, result.reason);
      logger.warn(warnStr, result.reason);
    }
  });

  return results.filter((r) => r.status !== 'rejected').length;
};

export const notifyEventMembersAboutResultDate = async (event: IEventDb, users: IUser[], resultDate: Date): Promise<number> => {
  if (users.length === 0) {
    return 0;
  }

  const eventLink = await getBotUrl().then((url) => `${url}?startapp=event${event._id}`);
  const options: TelegramBot.SendMessageOptions = { disable_web_page_preview: true };
  const uniqueUsers = [...(new Map(users.map((u) => [u.tgId, u])).values())];
  const dateString = format(resultDate, 'dd.MM.yyyy');

  const results = await Promise.allSettled(uniqueUsers.map((user) => {
    const loc = getTgLocalizeByCode(user.tgLanguageCode);
    const text = TelegramLocalize.ResultDateSelected[loc]
      .replace('{eventName}', event.name)
      .replace('{date}', dateString);

    const message = `${text}\n${eventLink}`;
    return bot.sendMessage(user.tgId, message, options);
  }));

  results.forEach((result, i) => {
    if (result.status === 'rejected') {
      const warnStr = `Cannot send result date notification to user ${uniqueUsers[i].tgId} for event ${event._id}`;
      console.warn(warnStr, result.reason);
      logger.warn(warnStr, result.reason);
    }
  });

  return results.filter((r) => r.status !== 'rejected').length;
};

export const notifyAdminAboutReport = async (report: IReportDb) => {
  const adminId = env.tgAdminId();
  const message = `New bug report:\n\n` +
    `Report ID: ${report._id}\n` +
    `User ID: ${report.userTgId}\n` +
    `Chat ID: ${report.chatId}\n` +
    `Description: ${report.description}\n` +
    `Created At: ${report.createdAt.toISOString()}\n` +
    `Status: ${report.status}`;
  if (report.screenshot) {
    await bot.sendPhoto(adminId, report.screenshot, { caption: message });
  } else {
    await bot.sendMessage(adminId, message);
  }
};

export const notifyUserAboutReportStatus = async (report: IReportDb) => {
  const message = `Your bug report has been updated:\n\n` +
    `Report ID: ${report._id}\n` +
    `Status: ${report.status}\n` +
    `Developer notes: ${report.developerNotes ?? 'No developer notes provided'}\n`;
  try {
    await bot.sendMessage(report.userTgId, message);
    console.log('User notified about report status', report._id);
    logger.info('User notified about report status', report._id);
  } catch (e) {
    console.error('Failed to notify user about report status', report._id, e);
    logger.error('Failed to notify user about report status', report._id, e);
  }
};
