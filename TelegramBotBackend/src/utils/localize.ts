import { User } from 'node-telegram-bot-api';


export const getTgLocalizeByCode = (languageCode?: string): Localization => {
  const loc = languageCode as Localization;
  return LocalizationSet.has(loc) ? loc : Localization.en;
};

export const getTgLocalize = (user?: User): Localization => {
  return getTgLocalizeByCode(user?.language_code);
};


export enum Localization { en = 'en', ru = 'ru', }
export const LocalizationSet = new Set(Object.values(Localization));

export type LocalizationKey = (keyof typeof Localization);
export type LocalizationPresetLeaf = Record<LocalizationKey, string>;

export type LocalizationPreset<T extends string = string> = {
  [K in T]: LocalizationPresetLeaf;
};