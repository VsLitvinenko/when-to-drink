import { LocalizationPreset } from '../../shared/localize';

enum LocalizeEnum {
  EventName = 'EventName',
  Member = 'Member',
  Initiator = 'Initiator',
  Starts = 'Starts',
  Ends = 'Ends',
  DaysOfWeek = 'DaysOfWeek',
  Description = 'Description',
  Refresh = 'Refresh',
  Share = 'Share',
  Link = 'Link',
  Notify = 'Notify',
  NotifyQuestion = 'NotifyQuestion',
  NotifyDetails = 'NotifyDetails',
  NotifyAction = 'NotifyAction',
  Edit = 'Edit',
  Delete = 'Delete',
  ClipboardLink = 'ClipboardLink',
  EventWasDeleted = 'EventWasDeleted',
  DeleteQuestion = 'DeleteQuestion',
  CannotBeUndone = 'CannotBeUndone',
  Leave = 'Leave',
  LeaveQuestion = 'LeaveQuestion',
  YouCanJoinLater = 'YouCanJoinLater',
  EventWasLeft = 'EventWasLeft',
  YouCanVoteLater = 'YouCanVoteLater',
  JoinInvitation = 'JoinInvitation',
  JoinAction = 'JoinAction',
  NotificationSent = 'NotificationSent',
  AllAnswered = 'AllAnswered',
}

export const EventMainInfoLocalize: LocalizationPreset<LocalizeEnum> = {
  EventName: {
    en: 'Event name',
    ru: 'Название события',
  },
  Member: {
    en: 'member',
    ru: 'участник',
  },
  Initiator: {
    en: 'Initiator',
    ru: 'Инициатор',
  },
  Starts: {
    en: 'Starts',
    ru: 'Начало',
  },
  Ends: {
    en: 'Ends',
    ru: 'Конец',
  },
  DaysOfWeek: {
    en: 'Days of week',
    ru: 'Дни недели',
  },
  Description: {
    en: 'Description',
    ru: 'Описание',
  },
  Refresh: {
    en: 'Refresh',
    ru: 'Обновить',
  },
  Share: {
    en: 'Share',
    ru: 'Поделиться',
  },
  Link: {
    en: 'Link',
    ru: 'Ссылка',
  },
  Notify: {
    en: 'Notify',
    ru: 'Напомнить',
  },
  NotifyQuestion: {
    en: 'Send reminders?',
    ru: 'Отправить напоминание?',
  },
  NotifyDetails: {
    en: 'The bot will notify members who have not voted yet. Once per hour at most.',
    ru: 'Бот отправит уведомление тем, кто ещё не проголосовал. Не чаще раза в час.',
  },
  NotifyAction: {
    en: 'Send',
    ru: 'Отправить',
  },
  Edit: {
    en: 'Edit',
    ru: 'Изменить',
  },
  Delete: {
    en: 'Delete',
    ru: 'Удалить',
  },
  ClipboardLink: {
    en: 'Link was copied to clipboard',
    ru: 'Ссылка скопирована в буфер обмена',
  },
  EventWasDeleted: {
    en: 'Event was successfully deleted',
    ru: 'Событие было успешно удалено',
  },
  DeleteQuestion: {
    en: 'Delete event?',
    ru: 'Удалить событие?',
  },
  CannotBeUndone: {
    en: 'This cannot be undone',
    ru: 'Это нельзя отменить',
  },
  Leave: {
    en: 'Leave',
    ru: 'Покинуть',
  },
  LeaveQuestion: {
    en: 'Leave event?',
    ru: 'Покинуть событие?',
  },
  YouCanJoinLater: {
    en: 'You can join again later, but your vote will be lost',
    ru: 'Вы сможете присоединиться снова позже, но ваш голос будет утерян',
  },
  EventWasLeft: {
    en: 'You have left the event',
    ru: 'Вы покинули событие',
  },
  YouCanVoteLater: {
    en: 'And pick the dates whenever works for you',
    ru: 'А даты выбери, когда будет удобно',
  },
  JoinInvitation: {
    en: 'Join this event!',
    ru: 'Присоединись к событию!',
  },
  JoinAction: {
    en: 'I am in',
    ru: 'Я в деле',
  },
  NotificationSent: {
    en: 'Reminder was sent to the members',
    ru: 'Напоминание отправлено участникам',
  },
  AllAnswered: {
    en: 'Everyone has already answered',
    ru: 'Все уже ответили',
  },
};
