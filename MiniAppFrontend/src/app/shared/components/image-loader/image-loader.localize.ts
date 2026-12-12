import { LocalizationPreset } from '../../localize';

enum LocalizeEnum {
  ChooseImage = 'ChooseImage',
  RemoveImage = 'RemoveImage',
  UnsupportedFileFormat = 'UnsupportedFileFormat',
}

export const ImageLoaderLocalize: LocalizationPreset<LocalizeEnum> = {
  ChooseImage: {
    en: 'Choose any image',
    ru: 'Выбрать фото',
  },
  RemoveImage: {
    en: 'Remove image',
    ru: 'Удалить фото',
  },
  UnsupportedFileFormat: {
    en: 'File format is not supported',
    ru: 'Формат файла не поддерживается',
  },
};
