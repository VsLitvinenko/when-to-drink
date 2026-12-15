import { getUserById, IEventDb } from '../database';


type TUserMentionInfo = {
  tgId?: number | null;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
};


export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      default: return '&#39;';
    }
  });

export const fillTemplate = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);


export const getEventCreator = async (event: IEventDb): Promise<TUserMentionInfo | null> => {
  const creator = event.creator;
  if (!creator) {
    return null;
  }
  // creator may be already populated (e.g. populate) or just an id
  if (typeof creator === 'object' && creator.tgId) {
    return creator as TUserMentionInfo;
  }
  const user = await getUserById(creator);
  if (!user) {
    return null;
  }
  return (typeof user.toObject === 'function' ? user.toObject() : user) as TUserMentionInfo;
};


const getUserDisplayName = (user: TUserMentionInfo | null): string => {
  if (!user) {
    return '';
  }
  const fullName = [user.firstName, user.lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
  if (fullName) {
    return fullName;
  }
  return user.username ? `@${user.username}` : '';
};


export const buildUserMention = (user: TUserMentionInfo | null, fallbackName: string): string => {
  const name = escapeHtml(getUserDisplayName(user) || fallbackName);
  if (user?.username) {
    return `<a href="https://t.me/${encodeURIComponent(user.username)}">${name}</a>`;
  }
  if (user?.tgId) {
    return `<a href="tg://user?id=${user.tgId}">${name}</a>`;
  }
  return name;
};
