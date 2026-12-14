import { LocalizationPreset } from '../localize/localize.model';

enum LocalizeEnum {
  EventCreated = 'EventCreated',
  ShareWithFriends = 'ShareWithFriends',
  RemindToVote = 'RemindToVote',
  ResultDateSelected = 'ResultDateSelected',
};

export const NotificationsLocalize: LocalizationPreset<LocalizeEnum> = {
  EventCreated: {
    en: 'You have created a new event',
    ru: 'Вы создали новое событие',
  },
  ShareWithFriends: {
    en: 'Do not forget to share it with your friends!',
    ru: 'Не забудьте поделиться им с друзьями!'
  },
  RemindToVote: {
    en: 'Reminder: choose the days that work for you in the event "{eventName}".',
    ru: 'Напоминание: отметь подходящие дни в событии «{eventName}».',
  },
  ResultDateSelected: {
    en: 'The final date for the event "{eventName}" has been selected: {date}.',
    ru: 'Для события "{eventName}" выбрана итоговая дата: {date}.',
  },
};