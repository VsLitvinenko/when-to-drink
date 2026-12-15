import { LocalizationPreset } from '../../shared/localize';

enum LocalizeEnum {
  Member = 'Member',
  NoData = 'NoData',
  NoTimeOverlap = 'NoTimeOverlap',
  SelectDate = 'SelectDate',
  CancelSelection = 'CancelSelection',
  ChangeSelection = 'ChangeSelection',
  ResultNotified = 'ResultNotified',
  NotifyQuestion = 'NotifyQuestion',
  NotifyDetails = 'NotifyDetails',
  NotifyAction = 'NotifyAction',
  NobodyToNotify = 'NobodyToNotify',
  ResultDateBecameEmpty = 'ResultDateBecameEmpty',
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
  NotifyQuestion: {
    en: 'Notify members?',
    ru: 'Уведомить участников?',
  },
  NotifyDetails: {
    en: 'The bot will notify all event participants about the selected date. Once per hour at most.',
    ru: 'Бот отправит всем участникам события уведомление о выбранной дате. Не чаще раза в час.',
  },
  NotifyAction: {
    en: 'Send',
    ru: 'Отправить',
  },
  NobodyToNotify: {
    en: 'No members to notify',
    ru: 'Нет участников, которым можно отправить уведомление',
  },
  ResultDateBecameEmpty: {
    en: 'Seems like no one is choosing this date anymore',
    ru: 'Похоже, эту дату больше никто не выбирает',
  }
};
