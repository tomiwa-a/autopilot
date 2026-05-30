export class FloatingWidget {
  private host: HTMLDivElement;
  private shadow: ShadowRoot;
  private widget: HTMLDivElement;
  private popover: HTMLDivElement;
  private isOpen = false;
  private isDragging = false;
  private dragStart = { x: 0, y: 0 };
  private widgetStart = { x: 0, y: 0 };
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
        <svg class="ap-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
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
        bottom: 24px;
        right: 24px;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background: #1a1a2e;
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: grab;
        box-shadow: 0 4px 12px rgba(0,0,0,0.25);
        z-index: 2147483647;
        transition: box-shadow 0.2s, transform 0.2s;
        user-select: none;
      }
      .ap-widget:hover {
        box-shadow: 0 6px 20px rgba(0,0,0,0.35);
        transform: scale(1.05);
      }
      .ap-widget:active {
        cursor: grabbing;
      }
      .ap-icon {
        width: 22px;
        height: 22px;
      }
      .ap-popover {
        position: fixed;
        bottom: 84px;
        right: 24px;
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
        background: #1a1a2e;
        color: #fff;
        border: none;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s;
      }
      .ap-fill-btn:hover {
        background: #2d2d4e;
      }
    </style>`;
  }

  private setupEventListeners(): void {
    this.widget.addEventListener("mousedown", this.onDragStart);
    document.addEventListener("mousemove", this.onDrag);
    document.addEventListener("mouseup", this.onDragEnd);

    this.widget.addEventListener("click", this.onWidgetClick);

    this.shadow.querySelector(".ap-close-btn")?.addEventListener("click", this.closePopover);
    this.shadow.querySelector(".ap-fill-btn")?.addEventListener("click", this.onFillForm);
  }

  private onDragStart = (e: MouseEvent): void => {
    this.isDragging = false;
    this.dragStart = { x: e.clientX, y: e.clientY };
    this.widgetStart = {
      x: parseInt(this.widget.style.left, 10) || (window.innerWidth - 72),
      y: parseInt(this.widget.style.top, 10) || (window.innerHeight - 72),
    };
    this.widget.style.cursor = "grabbing";
    this.widget.style.transition = "none";
  };

  private onDrag = (e: MouseEvent): void => {
    if (e.buttons !== 1) {
      this.onDragEnd();
      return;
    }

    const dx = e.clientX - this.dragStart.x;
    const dy = e.clientY - this.dragStart.y;

    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      this.isDragging = true;
    }

    if (!this.isDragging) return;

    const newX = this.widgetStart.x + dx;
    const newY = this.widgetStart.y + dy;

    this.widget.style.left = `${newX}px`;
    this.widget.style.top = `${newY}px`;
    this.widget.style.right = "auto";
    this.widget.style.bottom = "auto";

    this.positionPopover();
  };

  private onDragEnd = (): void => {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.widget.style.cursor = "grab";
    this.widget.style.transition = "box-shadow 0.2s, transform 0.2s";
    this.savePosition();

    requestAnimationFrame(() => {
      this.widget.style.cursor = "grab";
    });
  };

  private onWidgetClick = (): void => {
    if (this.isDragging) return;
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
    const wLeft = parseInt(this.widget.style.left, 10);
    const wTop = parseInt(this.widget.style.top, 10);

    if (isNaN(wLeft) || isNaN(wTop)) return;

    this.popover.style.right = "auto";
    this.popover.style.left = "auto";
    this.popover.style.bottom = "auto";
    this.popover.style.top = `${wTop - 12 - this.popover.offsetHeight}px`;

    const popLeft = Math.max(8, Math.min(wLeft - 106, window.innerWidth - 268));
    this.popover.style.left = `${popLeft}px`;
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
        this.widget.style.right = "auto";
        this.widget.style.bottom = "auto";
      }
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
    document.removeEventListener("mousemove", this.onDrag);
    document.removeEventListener("mouseup", this.onDragEnd);
    this.host.remove();
  }
}
