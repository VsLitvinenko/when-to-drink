import { Pipe, PipeTransform } from '@angular/core';
import { runtimeConfig } from 'src/app/core/runtime-config';

@Pipe({
  name: 'dbImageSrc',
  standalone: true,
})

export class DbImageSrcPipe implements PipeTransform {
  transform(src: string | null | undefined): any {
    // already absolute (e.g. mock data or a remote url) — leave untouched
    if (!src || /^https?:\/\//i.test(src)) {
      return src;
    }
    return runtimeConfig.apiUrl.replace('/api', src);
  }
}
