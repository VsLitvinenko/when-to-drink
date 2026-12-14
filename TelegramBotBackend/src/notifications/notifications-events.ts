import { buildUserMention, escapeHtml, fillTemplate, getEventCreator } from './notify.helpers';
import { isUnreachableTgError, markUserUnreachable } from './tg-error.helper';
import { getTgLocalize, getTgLocalizeByCode } from '../utils/localize';
import { NotificationsLocalize } from './notifications.localize';
import { formatRuDateOnly, toDateOnly } from '../utils/date';
import { SendMessageOptions } from 'node-telegram-bot-api';
import { InitData } from '@telegram-apps/init-data-node';
import { bot, getBotUrl } from '../telegram';
import { IEventDb, IUser } from '../database';
import { createLogChild } from '../logs';

const logger = createLogChild('telegram', 'eventNotify');

/*-------------------------event notifications-------------------------*/

export const sendMessageOnCreateEvent = async (data: InitData, event: IEventDb) => {
  if (!data.user) {
    return;
  }

  try {
    const botUrl = await getBotUrl();
    const loc = getTgLocalize(data.user as any);
    const options: SendMessageOptions = { disable_web_page_preview: true };
    const eventLink = `${event.name} - ${botUrl}?startapp=event${event._id}`;
    const baseMessage = NotificationsLocalize.EventCreated[loc];
    const shareMessage = NotificationsLocalize.ShareWithFriends[loc];
    const message = `${baseMessage}:\n\n${eventLink}\n\n${shareMessage}`;
    await bot.sendMessage(data.user.id, message, options);
  } catch (e) {
    logger.warn(`Cannot send message to event ${event._id} creator`, data, event);
    console.log(`Cannot send message to event ${event._id} creator`);
    if (isUnreachableTgError(e) && data.user?.id) {
      await markUserUnreachable(data.user.id);
    }
    return;
  }
};

export const notifyEventMembersToVote = async (event: IEventDb, users: IUser[]): Promise<number> => {
  if (users.length === 0) {
    return 0;
  }

  const eventLink = await getBotUrl().then((url) => `${url}?startapp=event${event._id}`)
  const options: SendMessageOptions = { disable_web_page_preview: true, parse_mode: 'HTML' };
  const uniqueUsers = [...(new Map(users.map((u) => [u.tgId, u])).values())];
  const creator = await getEventCreator(event);

  const results = await Promise.allSettled(uniqueUsers.map((user) => {
    const loc = getTgLocalizeByCode(user.tgLanguageCode);
    const remindText = fillTemplate(NotificationsLocalize.RemindToVote[loc], {
      creatorName: buildUserMention(creator, NotificationsLocalize.UnknownCreator[loc]),
      eventName: escapeHtml(event.name),
    });
    const message = `${remindText}\n${escapeHtml(eventLink)}`;
    return bot.sendMessage(user.tgId, message, options);
  }));

  results.forEach((result, i) => {
    if (result.status === 'rejected') {
      const warnStr =  `Cannot send reminder to user ${uniqueUsers[i].tgId} for event ${event._id}`;
      console.warn(warnStr, result.reason);
      logger.warn(warnStr, result.reason);
      if (isUnreachableTgError(result.reason)) {
        void markUserUnreachable(uniqueUsers[i].tgId);
      }
    }
  });

  return results.filter((r) => r.status !== 'rejected').length;
};

export const notifyEventMembersAboutResultDate = async (event: IEventDb, users: IUser[], resultDate: Date): Promise<number> => {
  if (users.length === 0) {
    return 0;
  }

  const eventLink = await getBotUrl().then((url) => `${url}?startapp=event${event._id}`);
  const options: SendMessageOptions = { disable_web_page_preview: true, parse_mode: 'HTML' };
  const uniqueUsers = [...(new Map(users.map((u) => [u.tgId, u])).values())];
  const dateString = formatRuDateOnly(toDateOnly(resultDate));
  const creator = await getEventCreator(event);

  const results = await Promise.allSettled(uniqueUsers.map((user) => {
    const loc = getTgLocalizeByCode(user.tgLanguageCode);
    const text = fillTemplate(NotificationsLocalize.ResultDateSelected[loc], {
      creatorName: buildUserMention(creator, NotificationsLocalize.UnknownCreator[loc]),
      eventName: escapeHtml(event.name),
      date: dateString,
    });

    const message = `${text}\n${escapeHtml(eventLink)}`;
    return bot.sendMessage(user.tgId, message, options);
  }));

  results.forEach((result, i) => {
    if (result.status === 'rejected') {
      const warnStr = `Cannot send result date notification to user ${uniqueUsers[i].tgId} for event ${event._id}`;
      console.warn(warnStr, result.reason);
      logger.warn(warnStr, result.reason);
      if (isUnreachableTgError(result.reason)) {
        void markUserUnreachable(uniqueUsers[i].tgId);
      }
    }
  });

  return results.filter((r) => r.status !== 'rejected').length;
};
