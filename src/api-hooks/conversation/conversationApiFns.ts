import { authClient } from '@app/lib/api';
import type {
  ConversationDetailDto, ConversationListDto, ConversationSummaryDto, DayRange, QuestionDto, QuestionListDto,
} from '@typings/conversationApi';

export interface ConversationFilter {
  days: DayRange;
  /** Only talks with a question that waits for an answer. */
  waiting: boolean;
  search: string;
}

export function getConversationSummary(days: DayRange): Promise<ConversationSummaryDto> {
  return authClient.get<ConversationSummaryDto>(`/conversations/summary?days=${days}`);
}

export function getConversations({ days, waiting, search }: ConversationFilter, before: string | null): Promise<ConversationListDto> {
  const query = new URLSearchParams({ days: String(days) });
  if (waiting) query.set('waiting', 'true');
  if (search) query.set('search', search);
  if (before) query.set('before', before);
  return authClient.get<ConversationListDto>(`/conversations?${query.toString()}`);
}

export function getConversation(id: string): Promise<ConversationDetailDto> {
  return authClient.get<ConversationDetailDto>(`/conversations/${encodeURIComponent(id)}`);
}

export function deleteConversation(id: string): Promise<void> {
  return authClient.delete<void>(`/conversations/${encodeURIComponent(id)}`);
}

export function getQuestions(): Promise<QuestionListDto> {
  return authClient.get<QuestionListDto>('/questions');
}

export function answerQuestion(id: string, answer: string): Promise<QuestionDto> {
  return authClient.put<QuestionDto>(`/questions/${encodeURIComponent(id)}/answer`, { answer });
}

export function deleteQuestion(id: string): Promise<void> {
  return authClient.delete<void>(`/questions/${encodeURIComponent(id)}`);
}
