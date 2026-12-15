import { IonCheckbox, IonRange } from '@ionic/angular';
import { ResultFiltersLocalize } from './result-filters.localize';
import { Component, Input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SharedFeatureModule } from 'src/app/shared';
import { isNil } from 'lodash';
import { PanelComponent } from 'src/app/shared/components';

@Component({
  selector: 'app-result-filters',
  templateUrl: './result-filters.component.html',
  styleUrls: ['./result-filters.component.scss'],
  imports: [
    SharedFeatureModule,
    PanelComponent,
    IonCheckbox,
    IonRange,
    FormsModule,
  ],
})
export class ResultFiltersComponent {
  @Input() disabled: boolean | null = false;
  @Input({ required: true }) maxMembers!: number;
  @Input() set actualOverlap(n: number | null | undefined) {
    if (!isNil(n)) {
      this.membersCount.set(n);
    }
  }

  public readonly onlyReady = signal<boolean>(false);
  public readonly onlyWithMe = signal<boolean>(false);
  public readonly trimPast = signal<boolean>(true);
  public readonly membersCount = signal<number>(1);

  public readonly ResultFiltersLocalize = ResultFiltersLocalize;

  constructor() { }

}
