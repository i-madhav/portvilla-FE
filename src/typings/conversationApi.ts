// Mirrors portvilla-BE `src/conversation/dto/`. What visitors said, and what the
// agent could not answer.

/** How long the words of a talk are kept (`KEEP_TALKS_DAYS` in the backend). Visitors are told this number. */
export const KEEP_TALKS_DAYS = 90;
/** `MAX_ANSWER_LENGTH` in the backend. */
export const MAX_ANSWER_LENGTH = 600;

export type DayRange = 7 | 14 | 30 | 90;

export interface ConversationSummaryDto {
  days: number;
  talks: number;
  talksBefore: number;
  /** Talks in which the visitor asked something. */
  asked: number;
  /** Of `asked`, those where nothing was missed. */
  answeredAll: number;
  booked: number;
  bookedBefore: number;
  /** Questions that wait for an answer, whatever the period. */
  waiting: number;
}

export interface ConversationListItemDto {
  id: string;
  startedAt: string;
  durationSec: number;
  /** What the visitor said first; null when they only listened. */
  opening: string | null;
  /** It has a question that waits for an answer. */
  waiting: boolean;
}

export interface ConversationListDto {
  items: ConversationListItemDto[];
  hasMore: boolean;
}

export interface TurnDto {
  who: 'visitor' | 'agent';
  text: string;
  /** Seconds since the call began. */
  at: number;
}

export interface ConversationDetailDto extends ConversationListItemDto {
  summary: string | null;
  turns: TurnDto[];
  /** Titles of what was on screen, in order, each once. */
  shown: string[];
  missed: { questionId: string; said: string; waiting: boolean }[];
  booked: boolean;
}

export interface QuestionDto {
  id: string;
  text: string;
  /** Talks it came up in. */
  people: number;
  lastAskedAt: string;
  answer: string | null;
  answeredAt: string | null;
}

export interface QuestionListDto {
  /** Most asked first. */
  waiting: QuestionDto[];
  /** Newest answer first. */
  answered: QuestionDto[];
}
