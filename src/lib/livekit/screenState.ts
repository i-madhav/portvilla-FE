import type { FocusKey, IncomingSlide } from '@typings/slides';
import { focusKeyOf, isSlideLike, type UiCommand } from './uiCommands';

/**
 * What the agent's screen shows once every command so far has landed.
 *
 * Two inputs reach the same state:
 * - `ui-command` packets, applied one by one as they arrive (the live path);
 * - the agent's `portvilla.screen` attribute, which holds the whole state and
 *   which LiveKit hands to every browser that joins or rejoins. A packet sent
 *   while the browser was reconnecting is lost, the attribute is not.
 *
 * Mirrors `ScreenState` in `portvilla-agent/agent/core/screen.py` (decision 0007).
 */
export interface ScreenState {
  layout: 'centre' | 'pip';
  slide: IncomingSlide | null;
  /** What the agent is pointing at on that slide, or null. */
  focusKey: FocusKey | null;
  /** The intro agent has shown the waitlist. */
  waitlist: boolean;
}

export const SCREEN_ATTRIBUTE = 'portvilla.screen';
const SCREEN_VERSION = 1;

export const INITIAL_SCREEN: ScreenState = { layout: 'centre', slide: null, focusKey: null, waitlist: false };

export function applyCommand(state: ScreenState, cmd: UiCommand): ScreenState {
  switch (cmd.type) {
    case 'SHOW_SLIDE':
      // A slide implies the stage is in use, whether or not ORB_TO_PIP arrived
      // first. Every SHOW_SLIDE states its focus, so it also clears an old one.
      return { ...state, slide: cmd.payload, focusKey: cmd.focusKey, layout: 'pip' };
    case 'CLEAR_CONTENT':
      return { ...state, slide: null, focusKey: null };
    case 'ORB_TO_PIP':
      return { ...state, layout: 'pip' };
    case 'ORB_FULLSCREEN':
      return { ...state, layout: 'centre' };
    case 'SHOW_WAITLIST':
      return { ...state, waitlist: true };
  }
}

/**
 * Decode the attribute, or null when it is missing, malformed or from a
 * protocol version this page does not know: the page then keeps what it has.
 */
export function parseScreenSnapshot(text: string | undefined): ScreenState | null {
  if (!text) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;

  const { v, layout, slide, waitlist } = raw as Record<string, unknown>;
  if (v !== SCREEN_VERSION) return null;

  const shown = isSlideLike(slide) ? slide : null;
  return {
    layout: layout === 'pip' ? 'pip' : 'centre',
    slide: shown,
    focusKey: shown ? focusKeyOf(shown) : null,
    waitlist: waitlist === true,
  };
}
