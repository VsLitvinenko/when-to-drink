import { LocalizationPreset } from '../localize/localize.model';

enum LocalizeEnum {
  EventCreated = 'EventCreated',
  ShareWithFriends = 'ShareWithFriends',
  RemindToVote = 'RemindToVote',
  ResultDateSelected = 'ResultDateSelected',
  UnknownCreator = 'UnknownCreator',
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
    en: '{creatorName} reminds you to choose the days that work for you in the event "{eventName}".',
    ru: '{creatorName} напоминает вам: отметь подходящие дни в событии «{eventName}».',
  },
  ResultDateSelected: {
    en: '{creatorName} has chosen the final date for the event "{eventName}": {date}.',
    ru: '{creatorName} выбрал(а) итоговую дату события «{eventName}»: {date}.',
  },
  UnknownCreator: {
    en: 'Event creator',
    ru: 'Создатель события',
  },
};