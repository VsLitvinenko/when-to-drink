import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { SharedFeatureModule } from 'src/app/shared';
import { ResultViewDirective } from '../result-view.directive';
import { ResultViewLocalize } from '../result-view.localize';
import { ResultViewHelpers } from '../models';
import { dateOnlyMonthKey } from 'src/app/shared/helpers';
import { LocalizeService } from 'src/app/shared/localize';
import { SortByPipe } from 'src/app/shared/pipes';
import { groupBy } from 'lodash';

@Component({
  selector: 'app-result-view-list',
  templateUrl: './result-view-list.component.html',
  styleUrls: ['./result-view-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SharedFeatureModule,
    SortByPipe,
  ],
})
export class ResultViewListComponent {
  protected readonly data = inject(ResultViewDirective);

  protected readonly groupedDates = computed(() => {
    const dates = this.data.filteredDates();
    return groupBy(dates, (d) => dateOnlyMonthKey(d.date));
  });

  protected readonly Helpers = ResultViewHelpers;
  protected readonly ResultViewLocalize = ResultViewLocalize;

  private readonly loc = inject(LocalizeService);
  protected readonly localizeFormat$ = this.loc.localizationWithFormat$;

  constructor() { }

}
