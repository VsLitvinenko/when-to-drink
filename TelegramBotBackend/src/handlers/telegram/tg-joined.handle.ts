import { getActiveEventsByMember, isTgUserExist } from '../../database';
import { TelegramLocalize } from './telegram.localize';
import { getBotUrl } from '../../telegram';
import { getTgLocalize } from '../../utils/localize';
import TelegramBot from 'node-telegram-bot-api';


export const joinedCommandHandle = async (bot: TelegramBot, chatId: number, user: TelegramBot.User) => {
	const dbUser = await isTgUserExist(user.id);
	if (!dbUser) {
		return;
	}

	const events = await getActiveEventsByMember(dbUser)
		.select<{ _id: any, name: string }>(['_id', 'name']);

  const loc = getTgLocalize(user);
  const botUrl = await getBotUrl();

  if (!events || events.length === 0) {
    bot.sendMessage(chatId, TelegramLocalize.NoMemberEvents[loc]);
    return;
  }

  const options: TelegramBot.SendMessageOptions = { disable_web_page_preview: true };
  const eventLinks = events.map((e) => `${e.name} - ${botUrl}?startapp=event${e._id}`);
  const baseMessage = `${TelegramLocalize.AmountOfMemberEvents[loc]} - ${events.length}`;
  const message = `${baseMessage}:\n\n${eventLinks.join('\n\n')}`;
  await bot.sendMessage(chatId, message, options);
};
