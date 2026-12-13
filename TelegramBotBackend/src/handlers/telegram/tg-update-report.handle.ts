import { env } from '../../env';
import { updateReportById } from '../../database';
import { handleBotError } from '../../telegram';
import { notifyUserAboutReportStatus } from '../../notifications';
import TelegramBot from 'node-telegram-bot-api';
import { isValidObjectId } from 'mongoose';


export const updateReportCommandHandle = async (bot: TelegramBot, chatId: number, user: TelegramBot.User) => {
  if (user?.id !== env.tgAdminId()) {
    return;
  }
  
  const msgText = '*reportId*\n*status*\n*developerNotes*';
  const options: TelegramBot.SendMessageOptions = { reply_markup: { force_reply: true, selective: true } };
  const msgToReply = await bot.sendMessage(chatId, msgText, options);
  // reply listener
  const listener = bot.onReplyToMessage(chatId, msgToReply.message_id, async (reply) => {
    try {
      clearTimeout(timeout);
      bot.removeReplyListener(listener);
      if (!reply.text) {
        throw new Error('TgUpdateReportHandler: Wrong reply text');
      }

      const [reportId, status, developerNotes] = reply.text.split('\n');
      if (!isValidObjectId(reportId)) {
        throw new Error('TgUpdateReportHandler: Invalid report id');
      }
      const updated = await updateReportById(reportId, { status: status as any, developerNotes });
      if (!updated) {
        throw new Error('TgUpdateReportHandler: Cannot update report');
      }

      await notifyUserAboutReportStatus(updated);
      bot.sendMessage(chatId, `Report ${reportId} updated successfully.`, { reply_markup: { remove_keyboard: true } });
    } catch (e) {
      await handleBotError(reply, e);
    }
  });
  // remove listener after 5 minutes
  const timeout = setTimeout(() => bot.removeReplyListener(listener), 1000 * 60 * 5);
};
