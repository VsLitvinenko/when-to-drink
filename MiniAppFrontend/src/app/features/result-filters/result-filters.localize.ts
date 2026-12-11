import { LocalizationPreset } from '../../shared/localize';

enum LocalizeEnum {
  FilterResults = 'FilterResults',
  Only = 'Only',
  Ready = 'Ready',
  IgnorePastDates = 'IgnorePastDates',
  OnlyWithMe = 'OnlyWithMe',
  AtLeast = 'AtLeast',
  Member = 'Member',
}

export const ResultFiltersLocalize: LocalizationPreset<LocalizeEnum> = {
  FilterResults: {
    en: 'Filter results',
    ru: 'Фильтровать результаты',
  },
  Only: {
    en: 'Only',
    ru: 'Только',
  },
  Ready: {
    en: '"ready"',
    ru: '"готовы"',
  },
  IgnorePastDates: {
    en: 'Ignore past dates',
    ru: 'Убрать прошедшие даты',
  },
  OnlyWithMe: {
    en: 'Only with me',
    ru: 'Только со мной',
  },
  AtLeast: {
    en: 'At least',
    ru: 'Как минимум',
  },
  Member: {
    en: 'member',
    ru: 'участник',
  },
};
