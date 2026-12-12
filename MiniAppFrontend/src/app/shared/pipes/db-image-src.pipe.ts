import { Pipe, PipeTransform } from '@angular/core';
import { runtimeConfig } from 'src/app/core/runtime-config';

@Pipe({
  name: 'dbImageSrc',
  standalone: true,
})

export class DbImageSrcPipe implements PipeTransform {
  transform(src: string | null | undefined): any {
    return src ? runtimeConfig.apiUrl.replace('/api', src) : null;
  }
}
