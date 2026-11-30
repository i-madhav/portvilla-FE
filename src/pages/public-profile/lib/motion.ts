/**
 * The durations JavaScript has to know, mirrored from `tokens.css`.
 *
 * CSS runs the animation; these only decide when a finished layer may leave
 * the DOM, and when a count-up may start so it lands with its line. If a token
 * changes, change it here too — a shorter value cuts an exit off mid-fade, a
 * longer one merely keeps an invisible node a moment more.
 */
export const SLIDE_LEAVE_MS = 200; // --pv-t-quick: the outgoing slide
export const GROUND_FADE_MS = 420; // --pv-t-settle: the ground crossfade
export const COUNT_UP_MS = 420; // --pv-t-settle: a number counting up
export const STAGGER_MS = 40; // --pv-t-stagger: between two lines of an entrance
