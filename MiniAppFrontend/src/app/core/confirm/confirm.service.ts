import { MaybeLocalizationPresetLeaf, LocalizeService } from 'src/app/shared/localize';
import { ConfirmLocalize } from './confirm.localize';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface ConfirmOptions {
  header: MaybeLocalizationPresetLeaf;
  message: MaybeLocalizationPresetLeaf;
  cancelText?: MaybeLocalizationPresetLeaf;
  okText?: MaybeLocalizationPresetLeaf;
  okDanger?: boolean;
}

export interface ResolvedConfirmOptions {
  header: string;
  message: string;
  cancelText?: string;
  okText?: string;
  okDanger?: boolean;
}

@Injectable()
export abstract class ConfirmService {
  private readonly local = inject(LocalizeService);

  protected get cancelText(): string {
    return this.local.localizeSync(ConfirmLocalize.Cancel);
  }

  public abstract createConfirm(options: ConfirmOptions): Observable<boolean>;

  protected resolveOptions(options: ConfirmOptions): ResolvedConfirmOptions {
    const { header, message, cancelText, okText, okDanger } = options;
    return {
      header: this.local.localizeSync(header),
      message: this.local.localizeSync(message),
      cancelText: cancelText === undefined ? undefined : this.local.localizeSync(cancelText),
      okText: okText === undefined ? undefined : this.local.localizeSync(okText),
      okDanger,
    };
  }
}
