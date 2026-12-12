import { LocalizationPreset } from '../../shared/localize';

enum LocalizeEnum {
  Member = 'Member',
  NoData = 'NoData',
  NoTimeOverlap = 'NoTimeOverlap',
  SelectDate = 'SelectDate',
  CancelSelection = 'CancelSelection',
  ChangeSelection = 'ChangeSelection',
  ResultNotified = 'ResultNotified',
}

export const ResultViewLocalize: LocalizationPreset<LocalizeEnum> = {
  Member: {
    en: 'member',
    ru: 'участник',
  },
  NoData: {
    en: 'No data, try to change filters',
    ru: 'Пусто, попробуйте другие фильтры',
  },
  NoTimeOverlap: {
    en: 'No time overlap',
    ru: 'Нет общего времени',
  },
  SelectDate: {
    en: 'Select date',
    ru: 'Выбрать дату',
  },
  CancelSelection: {
    en: 'Cancel selection',
    ru: 'Отменить выбор',
  },
  ChangeSelection: {
    en: 'Change selection',
    ru: 'Поменять выбор',
  },
  ResultNotified: {
    en: 'Members have been notified about the selected date',
    ru: 'Участники уведомлены о выбранной дате',
  },
};
