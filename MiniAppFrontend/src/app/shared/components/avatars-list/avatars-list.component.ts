
import { Component, computed, input, ChangeDetectionStrategy } from '@angular/core';
import { IonAvatar } from '@ionic/angular';
import { UserItem } from '../users-list/users-list.component';
import { ImgLoadDirective } from '../../directives';
import { DbImageSrcPipe } from '../../pipes';

@Component({
  selector: 'app-avatars-list',
  templateUrl: './avatars-list.component.html',
  styleUrls: ['./avatars-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    IonAvatar,
    ImgLoadDirective,
    DbImageSrcPipe,
  ],
})
export class AvatarsListComponent {
  public readonly users = input.required<UserItem[]>();
  public readonly maxCount = input(8);

  public readonly sliced = computed(() => this.users().slice(0, this.maxCount()));
}
