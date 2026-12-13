import { AfterViewInit, ChangeDetectionStrategy, Component, effect, ElementRef, inject, input, model, OnDestroy } from '@angular/core';
import { isNil, isObject } from 'lodash';

let nextPanelId = 0;

@Component({
  selector: 'app-panel',
  templateUrl: './panel.component.html',
  styleUrls: ['./panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelComponent implements AfterViewInit, OnDestroy {
  public readonly expanded = model(false);
  public readonly externalAnimateEl = input<HTMLElement | string>();

  protected readonly contentId = `app-panel-content-${nextPanelId++}`;
  private readonly el = inject(ElementRef);
  private animateEl?: HTMLElement;

  private readonly mutationObserver = new MutationObserver((e) => {
    const mutation = e[0];
    if (!mutation) {
      return;
    } else if (mutation.addedNodes[0]) {
      this.onExpandAnimationStarts(e[0].addedNodes[0] as any);
    } else if (mutation.removedNodes[0]) {
      this.onCollapseAnimationEnds();
    }
  });

  constructor() {
    effect(() => {
      if (this.expanded() === false && this.animateEl) {
        this.onCollapseAnimationStarts();
      }
    });
  }

  ngAfterViewInit(): void {
    this.mutationObserver.observe(this.el.nativeElement, {
      childList: true,
      subtree: false,
    });
  }

  ngOnDestroy(): void {
    this.mutationObserver.disconnect();
  }

  protected toggle(): void {
    this.expanded.update((expanded) => !expanded);
  }

  protected onHeaderKeydown(event: KeyboardEvent): void {
    // ignore events coming from interactive elements inside the header
    if (event.target !== event.currentTarget) { return; }
    if (event.key !== 'Enter' && event.key !== ' ') { return; }

    event.preventDefault();
    this.toggle();
  }

  private onExpandAnimationStarts(contentEl: HTMLElement): void {
    this.animateEl = this.getAnimateEl();
    const cHeight = contentEl.clientHeight;
    if (!this.animateEl || cHeight === 0) {
      return;
    }

    this.animateEl.style.position = 'relative';
    this.animateEl.style.transition = 'transform 0.25s ease-in-out';

    this.animateEl.style.transform = `translateY(${cHeight}px)`;
    this.animateEl.style.top = `-${cHeight}px`;
  }

  private onCollapseAnimationStarts(): void {
    if (this.animateEl) {
      this.animateEl.style.transform = `translateY(0)`;
    }
  }

  private onCollapseAnimationEnds(): void {
    if (this.animateEl) {
      this.animateEl.style.top = '';
    }
  }

  private getAnimateEl(): HTMLElement | undefined {
    const v = this.externalAnimateEl();
    if (isNil(v)) {
      return undefined;
    } else if (isObject(v)) {
      return v;
    } else {
      return document.querySelector(v) ?? undefined;
    }
  }
}
