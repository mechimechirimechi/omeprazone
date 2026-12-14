export const GERAK: Readonly<Record<string, { x: number; y: number }>> = {
  KeyW: { x: 0, y: -1 },
  ArrowUp: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 },
  ArrowDown: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 },
  ArrowLeft: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

const SCROLL_PREVENT_CODES: ReadonlySet<string> = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
]);

export function arahGerak(tekan: ReadonlySet<string>): { x: number; y: number } {
  let x = 0;
  let y = 0;
  for (const kode of tekan) {
    const g = GERAK[kode];
    if (g) {
      x += g.x;
      y += g.y;
    }
  }
  const panjang = Math.hypot(x, y);
  return panjang === 0 ? { x: 0, y: 0 } : { x: x / panjang, y: y / panjang };
}

export function isMovementCode(code: string): boolean {
  return Object.prototype.hasOwnProperty.call(GERAK, code);
}

export function isInteractCode(code: string): boolean {
  return (
    code === "KeyE" ||
    code === "Space" ||
    code === "Enter" ||
    code === "NumpadEnter"
  );
}

export function isConfirmCode(code: string): boolean {
  return code === "Space" || code === "Enter" || code === "NumpadEnter";
}

/** Pintasan keyboard PC untuk membuka/menutup HP (tidak bentrok dengan gerak, E, P, Esc, H, M, R). */
export const TOMBOL_PONSEL = "KeyQ";

export function isPauseCode(code: string): boolean {
  return code === "Escape" || code === "KeyP";
}

/**
 * Memetakan `event.code` tombol angka baris atas maupun numpad ke angka 1..9
 * tanpa bergantung pada tata letak karakter keyboard.
 */
export function parseDigitCode(code: string): number | null {
  if (code.startsWith("Digit") && code.length === 6) {
    const n = Number(code.slice(5));
    if (n >= 1 && n <= 9) return n;
  }
  if (code.startsWith("Numpad") && code.length === 7) {
    const n = Number(code.slice(6));
    if (n >= 1 && n <= 9) return n;
  }
  return null;
}

export function hasBrowserShortcutModifier(e: KeyboardEvent): boolean {
  return e.ctrlKey || e.altKey || e.metaKey;
}

/**
 * Mengembalikan `true` bila fokus saat ini berada di elemen isian teks
 * (`<input>`, `<textarea>`, `<select>`, atau `contenteditable`) supaya tombol game diabaikan.
 */
export function isEditableElementFocused(target?: EventTarget | null): boolean {
  const checkEl = (el: unknown): boolean => {
    if (!el || typeof el !== "object") return false;
    const node = el as HTMLElement;
    const tag = node.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
      return true;
    }
    return Boolean(node.isContentEditable);
  };

  if (checkEl(target)) return true;
  if (typeof document !== "undefined" && checkEl(document.activeElement)) {
    return true;
  }
  return false;
}

export interface GameInputCallbacks {
  /** Mengembalikan `true` jika layar sedang memblokir gerak dunia (mis. jeda, modal resep/kuis/event, atau buku panduan terbuka). */
  isWorldMovementBlocked: () => boolean;
  /** Dipanggil sekali saat tombol non-repeat ditekan (untuk jeda, H, M, atau navigasi modal). Mengembalikan `true` jika tombol sudah ditangani oleh UI/sistem. */
  onSystemOrModalCode?: (code: string, event: KeyboardEvent) => boolean;
  /** Dipanggil saat jendela kehilangan fokus atau tab disembunyikan. */
  onFocusLost?: () => void;
}

/**
 * Pusat tunggal input keyboard PC berbasis `event.code`.
 * Dibaca langsung di dalam loop `PharmacyGameEngine` tanpa `setState` React per frame.
 */
export class GameKeyboardInput {
  public readonly pressedCodes: Set<string> = new Set<string>();
  private pendingInteractTrigger = false;
  private movementCancelTriggered = false;
  private attached = false;
  private readonly callbacks: GameInputCallbacks;

  constructor(callbacks: GameInputCallbacks) {
    this.callbacks = callbacks;
  }

  public attach(): void {
    if (this.attached || typeof window === "undefined") return;
    this.attached = true;
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleWindowBlur);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
  }

  public detach(): void {
    if (!this.attached || typeof window === "undefined") return;
    this.attached = false;
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleWindowBlur);
    document.removeEventListener(
      "visibilitychange",
      this.handleVisibilityChange,
    );
    this.clearAll();
  }

  public clearAll(): void {
    this.pressedCodes.clear();
    this.pendingInteractTrigger = false;
    this.movementCancelTriggered = false;
  }

  public consumeInteractTrigger(): boolean {
    const val = this.pendingInteractTrigger;
    this.pendingInteractTrigger = false;
    return val;
  }

  public consumeMovementCancelTrigger(): boolean {
    const val = this.movementCancelTriggered;
    this.movementCancelTriggered = false;
    return val;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    // Jangan pernah mencegat pintasan browser (Ctrl/Alt/Meta + tombol)
    if (hasBrowserShortcutModifier(e)) return;

    // Abaikan semua tombol game saat pemain mengetik di <input>/<textarea>
    if (isEditableElementFocused(e.target)) return;

    const code = e.code;

    // Cegah halaman ter-scroll oleh Panah atau Spasi
    if (SCROLL_PREVENT_CODES.has(code)) {
      e.preventDefault();
    }

    // Beri kesempatan handler sistem / modal terlebih dahulu (Esc, P, H, M, atau navigasi modal 1/2/3/Panah/Enter)
    if (!e.repeat && this.callbacks.onSystemOrModalCode) {
      const handled = this.callbacks.onSystemOrModalCode(code, e);
      if (handled) {
        e.preventDefault();
        if (this.callbacks.isWorldMovementBlocked()) {
          this.pressedCodes.clear();
          this.pendingInteractTrigger = false;
        }
        return;
      }
    }

    // Saat modal terbuka atau game dijeda, WASD/Panah tidak boleh menggerakkan karakter
    if (this.callbacks.isWorldMovementBlocked()) {
      this.pressedCodes.clear();
      this.pendingInteractTrigger = false;
      return;
    }

    if (isMovementCode(code)) {
      this.pressedCodes.add(code);
      this.movementCancelTriggered = true;
      return;
    }

    if (!e.repeat && isInteractCode(code)) {
      this.pendingInteractTrigger = true;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.pressedCodes.delete(e.code);
  };

  private handleWindowBlur = (): void => {
    this.clearAll();
    this.callbacks.onFocusLost?.();
  };

  private handleVisibilityChange = (): void => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      this.clearAll();
      this.callbacks.onFocusLost?.();
    }
  };
}
