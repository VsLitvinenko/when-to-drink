import { CommonModule } from '@angular/common';
import { Component, inject, input, linkedSignal, model } from '@angular/core';
import { IonAvatar, IonIcon, IonItem, IonLabel, IonList } from '@ionic/angular';
import { imageCompress, ImageCompressOptions } from '../../helpers';
import { ToastService } from 'src/app/core/services';
import { LocalizePipe, LocalizeService } from '../../localize';
import { ImageLoaderLocalize } from './image-loader.localize';
import { ImgLoadDirective } from '../../directives';

@Component({
  selector: 'app-image-loader',
  templateUrl: './image-loader.component.html',
  styleUrls: ['./image-loader.component.scss'],
  imports: [
    CommonModule,
    IonItem,
    IonList,
    IonAvatar,
    IonIcon,
    IonLabel,
    IonList,
    LocalizePipe,
    ImgLoadDirective,
  ],
  host: {
    '[class.disabled]': 'disabled()'
  },
})
export class ImageLoaderComponent {
  public readonly loadedImage = model<File | null | undefined>(undefined);
  public readonly disabled = input<boolean>(false);

  public readonly defaultPreview = input<string | null>();
  public readonly compressOptions = input<ImageCompressOptions | null>();

  protected readonly avatarPreview = linkedSignal(() => {
    const image = this.loadedImage();
    const preview = this.defaultPreview();
    return image ? URL.createObjectURL(image) : preview;
  });

  private readonly toast = inject(ToastService);
  private readonly localize = inject(LocalizeService);
  protected readonly ImageLoaderLocalize = ImageLoaderLocalize;

  constructor() { }

  protected async onAvatarSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';

    if (!file) {
      return;
    } else if (!file.type.startsWith('image/')) {
      const message = this.localize.localizeSync(ImageLoaderLocalize.UnsupportedFileFormat);
      this.toast.error(message);
      return;
    }

    const prepared = await imageCompress(file);
    this.loadedImage.set(prepared);
  }

  protected removeImage(): void {
    this.loadedImage.set(null);
    this.avatarPreview.set(null);
  }
}
