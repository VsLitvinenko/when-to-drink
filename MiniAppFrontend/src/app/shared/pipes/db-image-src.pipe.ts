import { Pipe, PipeTransform } from '@angular/core';
import { environment } from 'src/environments/environment';

@Pipe({
  name: 'dbImageSrc',
  standalone: true,
})

export class DbImageSrcPipe implements PipeTransform {
  transform(src: string | null | undefined): any {
    return src ? environment.apiUrl.replace('/api', src) : null;
  }
}
