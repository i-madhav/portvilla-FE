import { useOutletContext } from 'react-router-dom';
import type { ProfileDataResponseDto } from '@typings/profileApi';
import type { Completeness } from '../hooks/useProfileCompleteness';
import type { Edits } from './autosave';
import type { KnowledgeSectionId } from './knowledgeSections';

export interface DashboardContext {
  /** The profile with unsaved edits applied, so what was typed is what shows. */
  profile: ProfileDataResponseDto;
  completeness: Completeness;
  enabled: boolean;
  /**
   * Autosave an edit: it shows at once, is sent after a short pause, and the
   * top bar reports it. Call it on every change; there is no Save button.
   */
  save: (edits: Edits) => void;
  /**
   * Autosave an edit that is easy to regret — a delete, a move, a replaced
   * section — and offer Undo, which saves `previous` back.
   */
  saveWithUndo: (message: string, edits: Edits, previous: Edits) => void;
  /**
   * Offer Undo for something already saved, when putting it back takes more than
   * saving `previous`. One Undo is offered at a time, and editing what `previous`
   * covers withdraws it.
   */
  offerUndo: (message: string, previous: Edits, restore: () => void) => void;
  /**
   * Save now and learn whether it worked. Only for edits that are not finished
   * until the owner says so: a password, an accepted draft.
   */
  commit: (edits: Edits) => Promise<boolean>;
  jumpToKnowledge: (section: KnowledgeSectionId) => void;
}

export function useDashboard() {
  return useOutletContext<DashboardContext>();
}
