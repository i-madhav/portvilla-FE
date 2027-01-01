import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { DayRange } from '@typings/conversationApi';
import {
  answerQuestion, deleteConversation, deleteQuestion, getConversation, getConversationSummary, getConversations, getQuestions,
  type ConversationFilter,
} from './conversationApiFns';

const TALKS = ['conversations'] as const;
const QUESTIONS = ['questions'] as const;

export function useConversationSummary(days: DayRange) {
  return useQuery({
    queryKey: [...TALKS, 'summary', days],
    queryFn: () => getConversationSummary(days),
    placeholderData: keepPreviousData,
  });
}

/** Newest first, twenty at a time. */
export function useConversations(filter: ConversationFilter) {
  return useInfiniteQuery({
    queryKey: [...TALKS, 'list', filter],
    queryFn: ({ pageParam }) => getConversations(filter, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.hasMore ? last.items.at(-1)?.startedAt ?? null : null),
    placeholderData: keepPreviousData,
  });
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: [...TALKS, 'one', id],
    queryFn: () => getConversation(id ?? ''),
    enabled: id !== null,
  });
}

export function useDeleteConversation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: deleteConversation,
    onSuccess: (_, id) => {
      client.removeQueries({ queryKey: [...TALKS, 'one', id] });
      void client.invalidateQueries({ queryKey: TALKS });
    },
  });
}

export function useQuestions(enabled = true) {
  return useQuery({ queryKey: QUESTIONS, queryFn: getQuestions, enabled });
}

/** An answer also takes "Needs your answer" off the talks that asked. */
function useQuestionChange<T>(change: (input: T) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: async () => {
      void client.invalidateQueries({ queryKey: TALKS });
      await client.invalidateQueries({ queryKey: QUESTIONS });
    },
  });
}

export function useAnswerQuestion() {
  return useQuestionChange(({ id, answer }: { id: string; answer: string }) => answerQuestion(id, answer));
}

export function useDeleteQuestion() {
  return useQuestionChange(deleteQuestion);
}
