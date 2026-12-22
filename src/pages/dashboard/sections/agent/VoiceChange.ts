import { useCallback } from 'react';
import type { AgentStackDto, UpdateAgentStackDto } from '@typings/profileApi';
import { useDashboard, type DashboardContext } from '../../lib/context';

/**
 * Puts a setup back exactly. A ready-made voice takes three requests: naming a
 * preset makes the server ignore every other field sent with it, and resets
 * what the agent understands and replies in to that preset's own.
 */
async function restore(commit: DashboardContext['commit'], before: AgentStackDto) {
  const { preset, stt, ...rest } = before;
  // Recognised terms are edited elsewhere; an undo here must not revert them.
  if (!(await commit({ agentStack: { ...rest, stt: { model: stt.model }, preset: null } }))) return;
  if (preset && (await commit({ agentStack: { preset } }))) await commit({ agentStack: { language: before.language } });
}

/**
 * Saves one choice and offers Undo. `commit` rather than the typing queue: a
 * queued preset merged with a later edit would make the server drop that edit.
 */
export function useVoiceChange() {
  const { profile, commit, offerUndo } = useDashboard();

  return useCallback(async (title: string, patch: UpdateAgentStackDto, onUndo?: () => void) => {
    const before = profile.agentStack;
    if (!(await commit({ agentStack: patch }))) return false;
    const languageOnly = Object.keys(patch).every((group) => group === 'language');
    offerUndo(title, { agentStack: before }, () => {
      onUndo?.();
      if (languageOnly) void commit({ agentStack: { language: before.language } });
      else void restore(commit, before);
    });
    return true;
  }, [profile.agentStack, commit, offerUndo]);
}

export type VoiceChange = ReturnType<typeof useVoiceChange>;
