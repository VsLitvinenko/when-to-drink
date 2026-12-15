import { createLogChild } from '../../logs';
import { bot } from '../../telegram';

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
  // getFileLink returns a URL containing the bot token;
  // it never leaves the server, only the downloaded bytes are handed to clients.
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