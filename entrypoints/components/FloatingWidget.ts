export class FloatingWidget {
  private host: HTMLDivElement;
  private shadow: ShadowRoot;
  private widget: HTMLDivElement;
  private popover: HTMLDivElement;
  private isOpen = false;
  private isPointerDownOnWidget = false;
  private hasDragged = false;
  private dragOffset = { x: 0, y: 0 };
  private pointerStart = { x: 0, y: 0 };
  private observer: MutationObserver | null = null;

  constructor() {
    this.host = document.createElement("div");
    this.host.id = "autopilot-widget-host";
    this.shadow = this.host.attachShadow({ mode: "closed" });

    this.render();
    this.widget = this.shadow.querySelector(".ap-widget") as HTMLDivElement;
    this.popover = this.shadow.querySelector(".ap-popover") as HTMLDivElement;

    this.restorePosition();
    document.body.appendChild(this.host);

    this.setupEventListeners();
    this.watchPresence();
  }

  private render(): void {
    const styles = this.renderStyles();
    const html = `
      ${styles}
      <div class="ap-widget" title="AutoPilot">
        <svg class="ap-icon" viewBox="0 0 24 24" fill="none">
          <defs>
            <linearGradient id="ap-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#F97316" />
              <stop offset="100%" stop-color="#EF4444" />
            </linearGradient>
          </defs>
          <circle cx="12" cy="12" r="10" stroke="url(#ap-gradient)" stroke-width="1.5" />
          <path d="M12 4L14 11L20 12L14 13L12 20L10 13L4 12L10 11Z" fill="url(#ap-gradient)" />
          <circle cx="12" cy="12" r="2" fill="#0f172a" />
        </svg>
      </div>
      <div class="ap-popover">
        <div class="ap-popover-header">
          <span class="ap-popover-title">AutoPilot</span>
          <button class="ap-close-btn">✕</button>
        </div>
        <div class="ap-popover-body">
          <button class="ap-fill-btn">Fill Form</button>
        </div>
      </div>
    `;

    this.shadow.innerHTML = html;
  }

  private renderStyles(): string {
    return `<style>
      .ap-widget {
        position: fixed;
        left: 16px;
        top: calc(100vh - 56px);
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: grab;
        box-shadow: 0 4px 14px rgba(0,0,0,0.3);
        z-index: 2147483647;
        transition: box-shadow 0.2s, transform 0.2s;
        user-select: none;
      }
      .ap-widget:hover {
        box-shadow: 0 4px 20px rgba(249,115,22,0.25), 0 6px 24px rgba(0,0,0,0.25);
        transform: scale(1.05);
      }
      .ap-widget:active {
        cursor: grabbing;
      }
      .ap-icon {
        width: 18px;
        height: 18px;
      }
      .ap-popover {
        position: fixed;
        left: 16px;
        top: calc(100vh - 280px);
        width: 260px;
        background: #fff;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.18);
        z-index: 2147483647;
        opacity: 0;
        transform: translateY(8px) scale(0.96);
        pointer-events: none;
        overflow: hidden;
        transition: opacity 0.2s ease, transform 0.2s ease;
      }
      .ap-popover.open {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }
      .ap-popover-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 16px 8px;
      }
      .ap-popover-title {
        font-size: 14px;
        font-weight: 700;
        color: #1a1a2e;
      }
      .ap-close-btn {
        background: none;
        border: none;
        color: #999;
        font-size: 14px;
        cursor: pointer;
        padding: 4px;
        line-height: 1;
        border-radius: 4px;
      }
      .ap-close-btn:hover {
        color: #333;
        background: #f0f0f0;
      }
      .ap-popover-body {
        padding: 8px 16px 16px;
      }
      .ap-fill-btn {
        width: 100%;
        padding: 10px 16px;
        background: linear-gradient(135deg, #F97316, #EF4444);
        color: #fff;
        border: none;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: opacity 0.15s;
      }
      .ap-fill-btn:hover {
        opacity: 0.9;
      }
    </style>`;
  }

  private setupEventListeners(): void {
    this.widget.addEventListener("mousedown", this.onDragStart);
    window.addEventListener("mousemove", this.onDrag);
    window.addEventListener("mouseup", this.onDragEnd);

    this.widget.addEventListener("click", this.onWidgetClick);

    this.shadow.querySelector(".ap-close-btn")?.addEventListener("click", this.closePopover);
    this.shadow.querySelector(".ap-fill-btn")?.addEventListener("click", this.onFillForm);
  }

  private onDragStart = (e: MouseEvent): void => {
    if (e.button !== 0) return;

    const rect = this.widget.getBoundingClientRect();
    this.isPointerDownOnWidget = true;
    this.hasDragged = false;
    this.pointerStart = { x: e.clientX, y: e.clientY };
    this.dragOffset = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };

    this.widget.style.cursor = "grabbing";
    this.widget.style.transition = "none";
    e.preventDefault();
  };

  private onDrag = (e: MouseEvent): void => {
    if (!this.isPointerDownOnWidget) {
      return;
    }

    const dx = e.clientX - this.pointerStart.x;
    const dy = e.clientY - this.pointerStart.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      this.hasDragged = true;
    }

    const newX = this.clamp(
      e.clientX - this.dragOffset.x,
      8,
      window.innerWidth - this.widget.offsetWidth - 8,
    );
    const newY = this.clamp(
      e.clientY - this.dragOffset.y,
      8,
      window.innerHeight - this.widget.offsetHeight - 8,
    );

    this.widget.style.left = `${newX}px`;
    this.widget.style.top = `${newY}px`;

    this.positionPopover();
  };

  private onDragEnd = (): void => {
    if (!this.isPointerDownOnWidget) return;

    this.isPointerDownOnWidget = false;
    this.widget.style.cursor = "grab";
    this.widget.style.transition = "box-shadow 0.2s, transform 0.2s";
    if (this.hasDragged) {
      this.savePosition();
    }

    requestAnimationFrame(() => {
      this.widget.style.cursor = "grab";
    });
  };

  private onWidgetClick = (): void => {
    if (this.hasDragged) {
      this.hasDragged = false;
      return;
    }

    this.togglePopover();
  };

  private togglePopover(): void {
    this.isOpen = !this.isOpen;
    this.popover.classList.toggle("open", this.isOpen);
    if (this.isOpen) this.positionPopover();
  }

  private closePopover = (): void => {
    this.isOpen = false;
    this.popover.classList.remove("open");
  };

  private positionPopover(): void {
    const wRect = this.widget.getBoundingClientRect();
    const popWidth = this.popover.offsetWidth || 260;
    const popHeight = this.popover.offsetHeight || 120;

    const left = this.clamp(wRect.left, 8, window.innerWidth - popWidth - 8);
    const preferredTop = wRect.top - popHeight - 10;
    const top = preferredTop >= 8 ? preferredTop : wRect.bottom + 10;

    this.popover.style.left = `${left}px`;
    this.popover.style.top = `${this.clamp(top, 8, window.innerHeight - popHeight - 8)}px`;
  }

  private onFillForm = (): void => {
    this.closePopover();
  };

  private savePosition(): void {
    const left = this.widget.style.left;
    const top = this.widget.style.top;
    if (left && top) {
      try {
        localStorage.setItem("autopilot_widget_left", left);
        localStorage.setItem("autopilot_widget_top", top);
      } catch {}
    }
  }

  private restorePosition(): void {
    try {
      const left = localStorage.getItem("autopilot_widget_left");
      const top = localStorage.getItem("autopilot_widget_top");
      if (left && top) {
        this.widget.style.left = left;
        this.widget.style.top = top;
        return;
      }

      this.widget.style.left = "16px";
      this.widget.style.top = `${window.innerHeight - 56}px`;
    } catch {}
  }

  private watchPresence(): void {
    this.observer = new MutationObserver(() => {
      if (!document.body.contains(this.host)) {
        document.body.appendChild(this.host);
      }
    });

    if (document.body) {
      this.observer.observe(document.body, { childList: true, subtree: false });
    }
  }

  destroy(): void {
    this.observer?.disconnect();
    window.removeEventListener("mousemove", this.onDrag);
    window.removeEventListener("mouseup", this.onDragEnd);
    this.host.remove();
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(value, max));
  }
}
