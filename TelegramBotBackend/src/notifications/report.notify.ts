import { bot } from '../telegram';
import { IReportDb } from '../database';
import { env } from '../env';
import { createLogChild } from '../logs';

const logger = createLogChild('telegram', 'reportNotify');

/*-------------------------report notifications-------------------------*/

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
