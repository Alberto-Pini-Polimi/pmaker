export type PillScrollbarAxis = "vertical" | "horizontal";

export interface PillScrollbarOptions {
  axis: PillScrollbarAxis;
  insetStart?: number;
  insetEnd?: number;
}

export class PillScrollbar {
  private readonly track: HTMLDivElement;
  private readonly thumb: HTMLDivElement;
  private readonly resizeObserver: ResizeObserver;
  private readonly insetStart: number;
  private readonly insetEnd: number;
  private hideTimer: number | undefined;
  private dragging = false;
  private dragOffset = 0;
  private thumbOffset = 0;
  private thumbLength = 0;

  constructor(
    private readonly scrollElement: HTMLElement,
    private readonly host: HTMLElement,
    private readonly options: PillScrollbarOptions
  ) {
    this.insetStart = Math.max(0, options.insetStart ?? 0);
    this.insetEnd = Math.max(0, options.insetEnd ?? 0);

    this.track = document.createElement("div");
    this.track.className = `pill-scrollbar pill-scrollbar--${options.axis}`;
    this.track.setAttribute("aria-hidden", "true");
    this.thumb = document.createElement("div");
    this.thumb.className = "pill-scrollbar-thumb";
    this.track.append(this.thumb);
    this.host.append(this.track);

    this.scrollElement.addEventListener("scroll", this.handleScroll, { passive: true });
    this.scrollElement.addEventListener("pointerenter", this.handlePointerEnter);
    this.scrollElement.addEventListener("pointerleave", this.handlePointerLeave);
    this.track.addEventListener("pointerdown", this.handlePointerDown);
    this.track.addEventListener("pointermove", this.handlePointerMove);
    this.track.addEventListener("pointerup", this.handlePointerUp);
    this.track.addEventListener("pointercancel", this.handlePointerUp);
    this.track.addEventListener("pointerenter", this.handlePointerEnter);
    this.track.addEventListener("pointerleave", this.handlePointerLeave);

    this.resizeObserver = new ResizeObserver(() => this.update());
    this.resizeObserver.observe(this.scrollElement);
    this.resizeObserver.observe(this.host);
    this.update();
  }

  refresh(): void {
    this.update();
  }

  destroy(): void {
    if (this.hideTimer !== undefined) window.clearTimeout(this.hideTimer);
    this.resizeObserver.disconnect();
    this.scrollElement.removeEventListener("scroll", this.handleScroll);
    this.scrollElement.removeEventListener("pointerenter", this.handlePointerEnter);
    this.scrollElement.removeEventListener("pointerleave", this.handlePointerLeave);
    this.track.removeEventListener("pointerdown", this.handlePointerDown);
    this.track.removeEventListener("pointermove", this.handlePointerMove);
    this.track.removeEventListener("pointerup", this.handlePointerUp);
    this.track.removeEventListener("pointercancel", this.handlePointerUp);
    this.track.removeEventListener("pointerenter", this.handlePointerEnter);
    this.track.removeEventListener("pointerleave", this.handlePointerLeave);
    this.track.remove();
  }

  private handleScroll = (): void => {
    this.update();
    this.reveal();
  };

  private handlePointerEnter = (): void => {
    this.reveal();
  };

  private handlePointerLeave = (): void => {
    this.scheduleHide();
  };

  private handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || this.track.hidden) return;
    event.preventDefault();

    const offset = this.pointerOffset(event);
    const insideThumb = offset >= this.thumbOffset && offset <= this.thumbOffset + this.thumbLength;
    this.dragOffset = insideThumb ? offset - this.thumbOffset : this.thumbLength / 2;
    this.dragging = true;
    this.track.setPointerCapture(event.pointerId);
    this.reveal();
    this.applyPointer(event);
  };

  private handlePointerMove = (event: PointerEvent): void => {
    if (!this.dragging) return;
    this.applyPointer(event);
  };

  private handlePointerUp = (event: PointerEvent): void => {
    if (!this.dragging) return;
    this.dragging = false;
    if (this.track.hasPointerCapture(event.pointerId)) {
      this.track.releasePointerCapture(event.pointerId);
    }
    this.scheduleHide();
  };

  private pointerOffset(event: PointerEvent): number {
    const bounds = this.track.getBoundingClientRect();
    return this.options.axis === "vertical"
      ? event.clientY - bounds.top
      : event.clientX - bounds.left;
  }

  private applyPointer(event: PointerEvent): void {
    const trackLength = this.options.axis === "vertical"
      ? this.track.clientHeight
      : this.track.clientWidth;
    const maxThumbOffset = Math.max(0, trackLength - this.thumbLength);
    const nextThumbOffset = Math.max(
      0,
      Math.min(maxThumbOffset, this.pointerOffset(event) - this.dragOffset)
    );
    const viewportSize = this.options.axis === "vertical"
      ? this.scrollElement.clientHeight
      : this.scrollElement.clientWidth;
    const contentSize = this.options.axis === "vertical"
      ? this.scrollElement.scrollHeight
      : this.scrollElement.scrollWidth;
    const maxScroll = Math.max(0, contentSize - viewportSize);
    const ratio = maxThumbOffset > 0 ? nextThumbOffset / maxThumbOffset : 0;

    if (this.options.axis === "vertical") this.scrollElement.scrollTop = ratio * maxScroll;
    else this.scrollElement.scrollLeft = ratio * maxScroll;

    this.update();
  }

  private update(): void {
    const vertical = this.options.axis === "vertical";
    const viewportSize = vertical
      ? this.scrollElement.clientHeight
      : this.scrollElement.clientWidth;
    const contentSize = vertical
      ? this.scrollElement.scrollHeight
      : this.scrollElement.scrollWidth;
    const overflow = contentSize - viewportSize;

    if (viewportSize <= 0 || overflow <= 1) {
      this.track.hidden = true;
      this.track.classList.remove("is-visible");
      return;
    }

    this.track.hidden = false;
    const hostBounds = this.host.getBoundingClientRect();
    const scrollBounds = this.scrollElement.getBoundingClientRect();

    if (vertical) {
      this.track.style.top = `${scrollBounds.top - hostBounds.top}px`;
      this.track.style.right = `${Math.max(1, hostBounds.right - scrollBounds.right + 2)}px`;
      this.track.style.height = `${viewportSize}px`;
      this.track.style.width = "8px";
    } else {
      const trackWidth = Math.max(0, viewportSize - this.insetStart - this.insetEnd);
      this.track.style.left = `${scrollBounds.left - hostBounds.left + this.insetStart}px`;
      this.track.style.bottom = `${Math.max(1, hostBounds.bottom - scrollBounds.bottom + 2)}px`;
      this.track.style.width = `${trackWidth}px`;
      this.track.style.height = "8px";
    }

    const trackLength = vertical
      ? viewportSize
      : Math.max(0, viewportSize - this.insetStart - this.insetEnd);
    this.thumbLength = Math.min(
      trackLength,
      Math.max(24, trackLength * (viewportSize / contentSize))
    );
    const maxThumbOffset = Math.max(0, trackLength - this.thumbLength);
    const scrollOffset = vertical
      ? this.scrollElement.scrollTop
      : this.scrollElement.scrollLeft;
    const maxScroll = Math.max(1, overflow);
    this.thumbOffset = (scrollOffset / maxScroll) * maxThumbOffset;

    if (vertical) {
      this.thumb.style.height = `${this.thumbLength}px`;
      this.thumb.style.width = "";
      this.thumb.style.transform = `translate3d(0, ${this.thumbOffset}px, 0)`;
    } else {
      this.thumb.style.width = `${this.thumbLength}px`;
      this.thumb.style.height = "";
      this.thumb.style.transform = `translate3d(${this.thumbOffset}px, 0, 0)`;
    }
  }

  private reveal(): void {
    if (this.track.hidden) return;
    if (this.hideTimer !== undefined) window.clearTimeout(this.hideTimer);
    this.track.classList.add("is-visible");
    if (!this.dragging) {
      this.hideTimer = window.setTimeout(() => {
        this.track.classList.remove("is-visible");
        this.hideTimer = undefined;
      }, 950);
    }
  }

  private scheduleHide(): void {
    if (this.hideTimer !== undefined) window.clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => {
      if (!this.dragging) this.track.classList.remove("is-visible");
      this.hideTimer = undefined;
    }, 950);
  }
}
