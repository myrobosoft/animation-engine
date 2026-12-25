interface Snapshot {
  json: string;
  label: string;
  time: number;
}

export class History {
  private stack: Snapshot[] = [];
  private cursor = -1;   // index آخرین snapshot فعال
  private max: number;

  constructor(max = 50) {
    this.max = max;
  }

  push(json: string, label: string): void {
    if (this.stack[this.cursor]?.json === json) return;
    // اگر کاربرها بعد از undo دوباره تغییر دادن، شاخه‌ی redo رو پاک کن
    if (this.cursor < this.stack.length - 1) {
      this.stack = this.stack.slice(0, this.cursor + 1);
    }
    this.stack.push({ json, label, time: Date.now() });
    if (this.stack.length > this.max) {
      this.stack.shift();
    } else {
      this.cursor++;
    }
  }

  /** جایگزینی وضعیت فعلی (آخرین snapshot) حین ویرایش‌های پیوسته مثل درگ. */
  replaceCurrent(json: string, label?: string): void {
    if (this.cursor < 0) {
      this.push(json, label || 'edit');
      return;
    }
    if (this.stack[this.cursor].json === json && label === undefined) return;
    this.stack[this.cursor] = {
      json,
      label: label ?? this.stack[this.cursor].label,
      time: Date.now(),
    };
  }

  undo(): string | null {
    if (!this.canUndo) return null;
    this.cursor--;
    return this.stack[this.cursor].json;
  }

  redo(): string | null {
    if (!this.canRedo) return null;
    this.cursor++;
    return this.stack[this.cursor].json;
  }

  get canUndo(): boolean { return this.cursor > 0; }
  get canRedo(): boolean { return this.cursor < this.stack.length - 1; }
  get size(): number { return this.stack.length; }
  clear(): void { this.stack = []; this.cursor = -1; }
}
