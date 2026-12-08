/*
 * Every word on the landing page, in one place. Q3 (who the page speaks to
 * first) is still open in the launch plan; its answer edits this file only.
 * Every factual claim here must be true of what has shipped.
 */

export const HEADLINE = ['Your portfolio, answering', 'questions out loud.'] as const;

export const NAV = {
  signIn: 'Sign in',
  create: 'Create your agent',
  skip: 'Skip intro',
  hint: 'Scroll to enter',
} as const;

/* The voice lines are the agreed wording from decision 0009 (agent repo): say what
   the voice is and what happens to the visitor's before the microphone is on. */
export const VOICE = {
  talk: 'Talk to Portvilla',
  consent:
    'You’re talking to an AI assistant. Your mic turns on only when you tap. What you say is turned into text by our speech providers so it can answer; we don’t keep a recording or a transcript.',
  listening: 'Listening. Go ahead and ask.',
  notReady: 'Portvilla’s voice is still connecting. Try again in a moment.',
  connecting: 'Connecting to Portvilla…',
  micBlocked: 'Your browser blocked the microphone. Allow it for this site, then tap again.',
} as const;
