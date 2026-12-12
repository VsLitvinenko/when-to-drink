import { LocalizationPreset } from '../../shared/localize';

enum LocalizeEnum {
  Results = 'Results',
  Vote = 'Vote',
  EventEnded = 'EventEnded',
  LeaveQuestion = 'LeaveQuestion',
  LoseUnsaved = 'LoseUnsaved',
  YouCanVoteLater = 'YouCanVoteLater',
  JoinInvitation = 'JoinInvitation',
  JoinAction = 'JoinAction',
  ResultDateSelected = 'ResultDateSelected',
  ResultDateMessage = 'ResultDateMessage',
  ShowResults = 'ShowResults',
}

export const VotePageLocalize: LocalizationPreset<LocalizeEnum> = {
  Results: {
    en: 'Results',
    ru: 'Результаты',
  },
  Vote: {
    en: 'Vote',
    ru: 'Выбрать даты',
  },
  EventEnded: {
    en: 'This event has already ended',
    ru: 'Это событие уже завершилось',
  },
  LeaveQuestion: {
    en: 'Leave this page?',
    ru: 'Покинуть эту страницу?',
  },
  LoseUnsaved: {
    en: 'You have unsaved changes',
    ru: 'Есть несохраненные изменения',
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
  ResultDateSelected: {
    en: 'Final date selected',
    ru: 'Итоговая дата выбрана',
  },
  ResultDateMessage: {
    en: 'The event will take place on {date}',
    ru: 'Событие состоится {date}',
  },
  ShowResults: {
    en: 'Results',
    ru: 'Результаты',
  },
};
