import { useEffect, useRef } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The control a pointer last pressed, kept because Safari does not focus a
 * button on click: there, `document.activeElement` at open is whatever held
 * focus before (a region, the body), and returning focus to it would drop the
 * user far from the button they pressed. One capture listener for the whole
 * app, installed by the first dialog that mounts.
 */
let pressed: HTMLElement | null = null;
let tracking = false;

function trackPresses(): void {
  if (tracking) return;
  tracking = true;
  document.addEventListener(
    'pointerdown',
    (event) => {
      pressed = event.target instanceof Element ? event.target.closest<HTMLElement>(FOCUSABLE) : null;
    },
    true,
  );
}

/** What opened the dialog: the focused control, or — when focus is not on one — the control just pressed. */
function openerOf(active: Element | null): HTMLElement | null {
  if (active instanceof HTMLElement && active.matches(FOCUSABLE)) return active;
  if (pressed?.isConnected) return pressed;
  return active instanceof HTMLElement ? active : null;
}

/** Open dialogs, newest last. Only the newest answers the keyboard. */
const stack: symbol[] = [];

/**
 * The behaviour every dialog owes its user: Escape closes it, focus moves in
 * on open and returns to the opener on close, and Tab stays inside while it is
 * open. Shared by `Drawer` and `Modal` so the two cannot drift apart.
 */
export function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  // Callers pass inline arrows, so a fresh `onClose` arrives every render. Held
  // in a ref, it cannot retrigger the effect — which would otherwise re-run the
  // cleanup and pull focus back to the opener while the dialog is still open.
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(trackPresses, []);

  useEffect(() => {
    if (!open) return;
    opener.current = openerOf(document.activeElement);
    ref.current?.focus();

    const self = Symbol('dialog');
    stack.push(self);
    const onKeyDown = (event: KeyboardEvent) => {
      if (stack[stack.length - 1] !== self) return;
      if (event.key === 'Escape') {
        event.stopPropagation();
        close.current();
        return;
      }
      if (event.key !== 'Tab' || !ref.current) return;
      const focusable = ref.current.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
        event.preventDefault();
        last.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      stack.splice(stack.indexOf(self), 1);
      opener.current?.focus?.();
    };
  }, [open]);

  return ref;
}
