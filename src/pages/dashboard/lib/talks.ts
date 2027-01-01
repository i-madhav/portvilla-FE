import type { TurnDto } from '@typings/conversationApi';
import { ROUTES } from '@routes/paths';

/** The picked question is in the query, not the path: `DirtyGuard` asks before a path changes, and looking at another question loses nothing. */
export const questionPath = (id: string): string => `${ROUTES.QUESTIONS}?pick=${encodeURIComponent(id)}`;

/** What to call a talk: the first thing the visitor said. */
export const talkTitle = (opening: string | null): string => opening ?? 'Listened without asking anything';

const plain = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Which of the agent's turns came right after a question it could not answer. */
export function missedTurns(turns: readonly TurnDto[], said: readonly string[]): ReadonlySet<number> {
  const questions = said.map(plain).filter(Boolean);
  const found = new Set<number>();
  turns.forEach((turn, index) => {
    if (turn.who !== 'visitor') return;
    const words = plain(turn.text);
    if (!questions.some((question) => words.includes(question))) return;
    const reply = turns.findIndex((next, i) => i > index && next.who === 'agent');
    if (reply > 0) found.add(reply);
  });
  return found;
}
