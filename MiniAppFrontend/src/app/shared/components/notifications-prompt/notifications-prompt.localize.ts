import { LocalizationPreset } from '../../localize';

enum LocalizeEnum {
  Title = 'Title',
  Message = 'Message',
  Allow = 'Allow',
  Dismiss = 'Dismiss',
  DismissForever = 'DismissForever',
}

export const NotificationsPromptLocalize: LocalizationPreset<LocalizeEnum> = {
  Title: {
    en: 'Enable notifications',
    ru: 'Включите уведомления',
  },
  Message: {
    en: 'The event creator will be able to send you reminders via the bot',
    ru: 'Создатель события сможет присылать вам напоминания через бота',
  },
  Allow: {
    en: 'Allow',
    ru: 'Разрешить',
  },
  Dismiss: {
    en: 'Dismiss',
    ru: 'Скрыть',
  },
  DismissForever: {
    en: 'Dismiss forever',
    ru: 'Скрыть навсегда',
  },
};
