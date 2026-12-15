import { IonButton, IonLabel, IonIcon, IonButtons, IonItem, IonNote, IonList, IonText } from '@ionic/angular';
import { LocalizeManyPipe, LocalizePipe } from './localize';
import { DateOnlyPipe } from './pipes/date-only.pipe';
import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';

const sharedFeatureImports = [
  CommonModule,
  LocalizePipe,
  LocalizeManyPipe,
  DateOnlyPipe,
  IonLabel,
  IonButton,
  IonButtons,
  IonIcon,
  IonList,
  IonItem,
  IonNote,
  IonText,
];

@NgModule({
  imports: [...sharedFeatureImports],
  exports: [...sharedFeatureImports],
})
export class SharedFeatureModule {}
