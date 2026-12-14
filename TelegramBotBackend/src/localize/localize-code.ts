import { User } from 'node-telegram-bot-api';
import { Localization, LocalizationSet } from './localize.model';


export const getTgLocalizeByCode = (languageCode?: string): Localization => {
  const loc = languageCode as Localization;
  return LocalizationSet.has(loc) ? loc : Localization.en;
};

export const getTgLocalize = (user?: User): Localization => {
  return getTgLocalizeByCode(user?.language_code);
};