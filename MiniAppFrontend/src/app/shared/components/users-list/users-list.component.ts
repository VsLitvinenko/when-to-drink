import { Component, computed, ContentChild, input, output, signal, TemplateRef } from '@angular/core';
import { IonAvatar, IonList, IonItem, IonLabel, IonSearchbar } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { LocalizePipe } from '../../localize';
import { UsersListLocalize } from './users-list.localize';
import { ImgLoadDirective } from '../../directives';
import { DbImageSrcPipe } from '../../pipes';

export interface UserItem {
  photoUrl: string;
  fullName: string;
}

export interface UserClickedEvent<TUser extends UserItem> {
  index: number;
  user: TUser;
}

@Component({
  selector: 'app-users-list',
  templateUrl: './users-list.component.html',
  styleUrls: ['./users-list.component.scss'],
  imports: [
    CommonModule,
    LocalizePipe,
    IonList,
    IonItem,
    IonAvatar,
    IonLabel,
    IonSearchbar,
    ImgLoadDirective,
    DbImageSrcPipe,
  ],
})
export class UsersListComponent<TUser extends UserItem> {
  public readonly users = input.required<TUser[]>();
  public readonly clickable = input(false);
  public readonly itemNgClass = input<((user: TUser) => any) | undefined>(undefined);

  protected readonly searchStr = signal<string | null | undefined>(null);

  protected readonly filteredUsers = computed(() => {
    const users = this.users();
    const searchStr = this.searchStr()?.toLowerCase();
    return !searchStr
      ? users
      : users.filter((user) => {
          const userName = user.fullName.toLowerCase();
          return userName.includes(searchStr!);
        });
  });

  public readonly searchFocused = output<boolean>();
  public readonly userClicked = output<UserClickedEvent<TUser>>();

  @ContentChild('altLabel', { static: true }) altLabelTemplateRef?: TemplateRef<any>;
  @ContentChild('end', { static: true }) endTemplateRef?: TemplateRef<any>;

  protected readonly UsersListLocalize = UsersListLocalize;

  protected onUserClicked(index: number, user: TUser): void {
    if (this.clickable()) {
      this.userClicked.emit({ index, user: {...user} });
    }
  }
}
